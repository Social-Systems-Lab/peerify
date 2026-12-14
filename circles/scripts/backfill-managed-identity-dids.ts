/**
 * Backfill: a did for artist/venue circles that have none (idempotent). Dry run by default.
 *
 * Managed identity circles (Peerify artist/band/venue personas, metadata.peerify.managedIdentity
 * === true) were created without a did until 2026-07-21 (commit c62f3f47). Posting as such a circle
 * needs its did: until 2026-12-14 the server then silently posted as the person behind it (on prod:
 * The Marsmallow Valentines' Community); now it refuses, and the profile switcher doesn't offer the
 * circle at all. This gives each one a did, so it can be posted as again.
 *
 * Existing content is untouched: old posts keep whatever author they were stored with.
 *
 * did format matches generateLocalDidAndPublicKey() in src/lib/auth/local-identity.ts: sha256 of a
 * freshly generated RSA-2048 public key (PEM). Only the did is stored: managed identities never sign
 * in, so no private key or keypair directory is needed.
 *
 * Hardened 2026-12-14: no default database URI, EXPECT_DB must match the URI's database, --apply
 * needs EXPECT_COUNT (the dry run's count), any other argument refuses, and it prints counts and
 * circle handles only (no dids, names or user data). Each write only sets a did on a circle that
 * still has none.
 *
 * Self-contained (only the mongodb package and node's crypto), so it can run from /tmp against a
 * checkout that doesn't have it. Run as peerify on the box, with the app env:
 *   Dry run: (set -a; . /srv/peerify/env/app.env; set +a; EXPECT_DB=<db> bun scripts/backfill-managed-identity-dids.ts)
 *   Apply:   (set -a; . /srv/peerify/env/app.env; set +a; EXPECT_DB=<db> EXPECT_COUNT=<n> bun scripts/backfill-managed-identity-dids.ts --apply)
 * Run sheet: scripts/backfill-managed-identity-dids.md.
 */

import crypto from "crypto";
import { MongoClient } from "mongodb";

const refuse = (message: string): never => {
    console.error(`Refusing to run: ${message}`);
    process.exit(1);
};

/** Parses the arguments and env; refuses (exit 1) before any connection when something is off. */
export const readOptions = (argv: string[], env: Record<string, string | undefined>) => {
    for (const arg of argv) {
        if (arg !== "--apply") refuse(`unknown argument ${arg}.`);
    }
    const apply = argv.includes("--apply");
    const uri = env.MONGODB_URI ?? refuse("MONGODB_URI is not set (source the app env).");
    const expectDb = env.EXPECT_DB ?? refuse("set EXPECT_DB to the database name the URI points at.");
    const dbName = new URL(uri).pathname.replace(/^\//, "");
    if (!dbName) refuse("MONGODB_URI names no database.");
    if (dbName !== expectDb) refuse(`MONGODB_URI points at database "${dbName}", not EXPECT_DB "${expectDb}".`);
    let expectCount: number | undefined;
    if (apply) {
        const raw = env.EXPECT_COUNT ?? refuse("--apply needs EXPECT_COUNT, the dry run's count.");
        if (!/^\d+$/.test(raw)) refuse("EXPECT_COUNT must be a whole number.");
        expectCount = Number(raw);
    }
    return { apply, uri, dbName, expectCount };
};

function generateDid(): string {
    const { publicKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
    const publicKeyPem = publicKey.export({ type: "pkcs1", format: "pem" }) as string;
    return crypto.createHash("sha256").update(publicKeyPem).digest("hex");
}

const MISSING_DID = { $or: [{ did: { $exists: false } }, { did: null }, { did: "" }] };

async function main() {
    const { apply, uri, dbName, expectCount } = readOptions(process.argv.slice(2), process.env);
    const mode = apply ? "apply" : "dry run";

    const client = new MongoClient(uri);
    await client.connect();
    try {
        const circles = client.db(dbName).collection("circles");
        const targets = await circles
            .find(
                { "metadata.peerify.managedIdentity": true, circleType: { $ne: "user" }, ...MISSING_DID },
                { projection: { _id: 1, handle: 1 } },
            )
            .sort({ handle: 1 })
            .toArray();

        console.log(`Database: ${dbName}. Mode: ${mode}.`);
        console.log(`Artist/venue circles without a did: ${targets.length}`);
        for (const c of targets) console.log(`  ${c.handle || `(no handle) ${c._id}`}`);

        if (!apply) {
            console.log(`\nDry run: nothing written. To apply: EXPECT_COUNT=${targets.length} ... --apply`);
            return;
        }
        if (targets.length !== expectCount) {
            refuse(`found ${targets.length} circles, not EXPECT_COUNT ${expectCount}. Run the dry run again.`);
        }

        const existingDids = new Set((await circles.distinct("did")).filter(Boolean).map(String));
        let updated = 0;
        for (const c of targets) {
            let did = generateDid();
            while (existingDids.has(did)) did = generateDid();
            existingDids.add(did);
            const result = await circles.updateOne({ _id: c._id, ...MISSING_DID }, { $set: { did } });
            updated += result.modifiedCount;
        }
        console.log(`\nApplied: circles given a did: ${updated} (of ${targets.length} planned).`);
    } finally {
        await client.close();
    }
}

if (process.argv[1]?.endsWith("backfill-managed-identity-dids.ts")) {
    main().catch((err) => {
        console.error(err instanceof Error ? err.message : err);
        process.exit(1);
    });
}
