// fake-mongosh.ts: runs a *.mongosh.js script, as written, in a node:vm sandbox standing in for
// mongosh 2.8.3, over in-memory collections. For the tests of the read-only prod check scripts.
//
// It reads arguments the way mongosh 2.8.3 does (BACKLOG 98, 2026-12-18): find(query, projection,
// options) and findOne(query, projection, options), where the second argument IS the projection
// (mongosh sets options.projection = it). So a script that writes find(q, { projection: { did: 1 } })
// asks for a field called "projection" and gets documents with only their _id, as on prod. The
// earlier hand-made fakes read that argument as driver options, which hid the bug.
//
// What the sandbox offers: print, quit, process.env, require("os") (hostname) and require("fs")
// (readFileSync from a given map of files), connect(uri), new Mongo(uri) with getDB/auth/adminCommand
// (listDatabases), ObjectId (callable with or without new) and a global db. Collections offer find,
// findOne, countDocuments, distinct and aggregate (answered by the test, per collection, since the
// scripts' pipelines are joins the fake doesn't evaluate). Any write throws.

import vm from "node:vm";
import { ObjectId } from "mongodb";
import { matchesFilter } from "@/lib/testing/fake-collection";

type Doc = Record<string, any>;

const isPlainObject = (value: unknown): value is Doc =>
    !!value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    !(value instanceof Date) &&
    !(value instanceof ObjectId) &&
    Object.prototype.toString.call(value) !== "[object RegExp]";

// Projection operators ($slice, $elemMatch, $meta) aren't used by the scripts; refuse rather than guess.
const isOperatorValue = (value: unknown) => isPlainObject(value) && Object.keys(value).some((k) => k.startsWith("$"));

// { a: { b: 1 } } is the nested form of { "a.b": 1 }, as in MongoDB 4.4+. That's why
// { projection: { did: 1 } } means the path "projection.did".
const flattenProjection = (projection: Doc, prefix = ""): [string, unknown][] =>
    Object.entries(projection).flatMap(([key, value]) => {
        if (isOperatorValue(value))
            throw new Error(`fake-mongosh: projection operator in ${prefix}${key} not supported`);
        return isPlainObject(value) && Object.keys(value).length > 0
            ? flattenProjection(value, `${prefix}${key}.`)
            : [[`${prefix}${key}`, value] as [string, unknown]];
    });

const clone = (value: unknown): any => {
    if (Array.isArray(value)) return value.map(clone);
    if (isPlainObject(value)) return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, clone(v)]));
    return value;
};

// Copies the value at parts from src into dst; through arrays element by element, as MongoDB does.
const includePath = (src: unknown, dst: Doc, parts: string[]) => {
    if (!isPlainObject(src)) return;
    const [head, ...rest] = parts;
    if (!(head in src)) return;
    const value = src[head];
    if (rest.length === 0) {
        dst[head] = clone(value);
        return;
    }
    if (Array.isArray(value)) {
        const existing: Doc[] = Array.isArray(dst[head]) ? dst[head] : value.map(() => ({}));
        value.forEach((element, i) => {
            if (isPlainObject(element)) includePath(element, (existing[i] ??= {}), rest);
        });
        dst[head] = existing.filter((element, i) => isPlainObject(value[i]));
        return;
    }
    if (!isPlainObject(value)) return;
    dst[head] = isPlainObject(dst[head]) ? dst[head] : {};
    includePath(value, dst[head], rest);
};

const excludePath = (doc: unknown, parts: string[]) => {
    if (Array.isArray(doc)) return doc.forEach((element) => excludePath(element, parts));
    if (!isPlainObject(doc)) return;
    const [head, ...rest] = parts;
    if (rest.length === 0) delete doc[head];
    else excludePath(doc[head], rest);
};

// MongoDB projection semantics: inclusion (with _id unless _id: 0) or exclusion, never mixed.
export const applyMongoshProjection = (doc: Doc, projection?: unknown): Doc => {
    if (projection === undefined || projection === null) return clone(doc);
    if (!isPlainObject(projection)) throw new Error("fake-mongosh: a projection must be an object");
    const entries = flattenProjection(projection);
    if (entries.length === 0) return clone(doc);
    const truthy = (v: unknown) => v === true || (typeof v === "number" && v !== 0);
    const idEntry = entries.find(([path]) => path === "_id");
    const others = entries.filter(([path]) => path !== "_id");
    const including = others.some(([, v]) => truthy(v));
    const excluding = others.some(([, v]) => !truthy(v));
    if (including && excluding) throw new Error("fake-mongosh: cannot mix inclusion and exclusion in a projection");
    if (including || (others.length === 0 && idEntry && truthy(idEntry[1]))) {
        const out: Doc = {};
        if (!idEntry || truthy(idEntry[1])) includePath(doc, out, ["_id"]);
        for (const [path] of others) includePath(doc, out, path.split("."));
        return out;
    }
    const out = clone(doc);
    for (const [path] of entries) excludePath(out, path.split("."));
    return out;
};

const getPath = (doc: unknown, path: string): unknown =>
    path.split(".").reduce<unknown>((value, part) => (isPlainObject(value) ? value[part] : undefined), doc);

const cursorOf = (docs: Doc[]) => {
    let rows = docs;
    const cursor = {
        toArray: () => rows.slice(),
        forEach: (fn: (doc: Doc) => void) => rows.forEach((doc) => fn(doc)),
        map: (fn: (doc: Doc) => unknown) => rows.map(fn),
        limit: (n: number) => {
            rows = rows.slice(0, n);
            return cursor;
        },
        hasNext: () => rows.length > 0,
        next: () => rows.shift(),
    };
    return cursor;
};

export type MongoshCalls = { name: string; args: unknown[] }[];

export const createMongoshCollection = (
    name: string,
    docs: Doc[],
    aggregate: (pipeline: Doc[]) => Doc[],
    calls: MongoshCalls,
) => {
    const refuse = (method: string) => () => {
        throw new Error(`fake-mongosh: ${name}.${method} is a write; these scripts must not write`);
    };
    return {
        find: (query: Doc = {}, projection?: unknown, options: Doc = {}) => {
            calls.push({ name: `${name}.find`, args: [query, projection, options] });
            const effective = projection ?? options.projection;
            return cursorOf(
                docs.filter((d) => matchesFilter(d, query)).map((d) => applyMongoshProjection(d, effective)),
            );
        },
        findOne: (query: Doc = {}, projection?: unknown, options: Doc = {}) => {
            calls.push({ name: `${name}.findOne`, args: [query, projection, options] });
            const found = docs.find((d) => matchesFilter(d, query));
            return found ? applyMongoshProjection(found, projection ?? options.projection) : null;
        },
        countDocuments: (query: Doc = {}) => docs.filter((d) => matchesFilter(d, query)).length,
        distinct: (field: string, query: Doc = {}) => {
            const values: unknown[] = [];
            for (const d of docs.filter((doc) => matchesFilter(doc, query))) {
                const v = getPath(d, field);
                for (const item of Array.isArray(v) ? v : [v]) {
                    if (item !== undefined && !values.some((seen) => String(seen) === String(item))) values.push(item);
                }
            }
            return values;
        },
        aggregate: (pipeline: Doc[]) => {
            calls.push({ name: `${name}.aggregate`, args: [pipeline] });
            return cursorOf(aggregate(pipeline));
        },
        insertOne: refuse("insertOne"),
        insertMany: refuse("insertMany"),
        updateOne: refuse("updateOne"),
        updateMany: refuse("updateMany"),
        replaceOne: refuse("replaceOne"),
        deleteOne: refuse("deleteOne"),
        deleteMany: refuse("deleteMany"),
        bulkWrite: refuse("bulkWrite"),
        findOneAndUpdate: refuse("findOneAndUpdate"),
    };
};

export type MongoshRunOptions = {
    env?: Record<string, string | undefined>;
    // The database the script connects to (by URI or getDB), and every collection in it.
    dbName: string;
    collections: Record<string, Doc[]>;
    // Pipeline results, per collection; a collection without one aggregates to nothing.
    aggregates?: Record<string, (pipeline: Doc[]) => Doc[]>;
    hostname?: string;
    // Files require("fs").readFileSync may read (e.g. the backup password file).
    files?: Record<string, string>;
    // Databases listDatabases reports (default: just dbName).
    databases?: string[];
};

export type MongoshRun = { lines: string[]; output: string; exitCode: number | null; calls: MongoshCalls };

class Quit extends Error {
    constructor(public code: number) {
        super(`quit(${code})`);
    }
}

export const runMongoshScript = (source: string, options: MongoshRunOptions): MongoshRun => {
    const lines: string[] = [];
    const calls: MongoshCalls = [];
    const dbFor = (name: string) => {
        const cache: Record<string, ReturnType<typeof createMongoshCollection>> = {};
        return {
            getName: () => name,
            getCollection: (collection: string) => {
                if (name !== options.dbName) throw new Error(`fake-mongosh: no database ${name}`);
                return (cache[collection] ??= createMongoshCollection(
                    collection,
                    (options.collections[collection] ??= []),
                    options.aggregates?.[collection] ?? (() => []),
                    calls,
                ));
            },
            adminCommand: (command: Doc) => {
                if (command.listDatabases) {
                    return { databases: (options.databases ?? [options.dbName]).map((n) => ({ name: n })) };
                }
                throw new Error(`fake-mongosh: adminCommand ${JSON.stringify(command)} not supported`);
            },
            auth: () => ({ ok: 1 }),
        };
    };
    const dbNameFromUri = (uri: string) => {
        const match = /^mongodb(?:\+srv)?:\/\/[^/]+\/([^?]*)/.exec(uri);
        return match && match[1] ? decodeURIComponent(match[1]) : "test";
    };
    const sandbox: Doc = {
        print: (...args: unknown[]) => lines.push(args.map(String).join(" ")),
        quit: (code = 0) => {
            throw new Quit(code);
        },
        process: { env: { ...(options.env ?? {}) } },
        require: (module: string) => {
            if (module === "os") return { hostname: () => options.hostname ?? "test-box" };
            if (module === "fs") {
                return {
                    readFileSync: (path: string) => {
                        const text = options.files?.[path];
                        if (text === undefined) throw new Error(`ENOENT: ${path}`);
                        return text;
                    },
                };
            }
            throw new Error(`fake-mongosh: require("${module}") not available`);
        },
        connect: (uri: string) => dbFor(dbNameFromUri(uri)),
        Mongo: function Mongo(this: Doc) {
            this.getDB = (name: string) => dbFor(name);
        },
        ObjectId: function (this: unknown, id?: string) {
            return new ObjectId(id);
        },
        ISODate: (value?: string) => (value ? new Date(value) : new Date()),
        Date,
        JSON,
        Math,
        Number,
        String,
        Set,
        Map,
        Array,
        Object,
        RegExp,
        console: { log: (...args: unknown[]) => lines.push(args.map(String).join(" ")) },
    };
    sandbox.db = dbFor("test");
    let exitCode: number | null = null;
    try {
        vm.runInNewContext(source, sandbox, { timeout: 10_000 });
    } catch (error) {
        if (error instanceof Quit) exitCode = error.code;
        else if (error && (error as Error).message?.startsWith("quit("))
            exitCode = Number(/\d+/.exec((error as Error).message)?.[0]);
        else throw error;
    }
    return { lines, output: lines.join("\n"), exitCode, calls };
};
