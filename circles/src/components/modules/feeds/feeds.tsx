// feeds.tsx

"use client"; // This component now uses client-side state for filters

import { FeedComponent, SHOW_NOTICEBOARD_SORT_TABS } from "./feed";
import { getPostsAction, getFeedByHandleAction } from "./actions";
import { Circle, SortingOptions, PostDisplay } from "@/models/models";
import { useState, useEffect, useTransition, useCallback } from "react";
import { useAtom } from "jotai";
import { userAtom } from "@/lib/data/atoms";

type PageProps = {
    circle: Circle;
    searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default function FeedsModule(props: PageProps) {
    const { circle, searchParams: searchParamsProp } = props;
    const [feed, setFeed] = useState<any>(null);
    // false until the feed is asked for: a refused or missing feed then shows a note, not "loading" forever
    const [feedChecked, setFeedChecked] = useState(false);
    const [posts, setPosts] = useState<PostDisplay[]>([]);
    const [sorting, setSorting] = useState<SortingOptions>("new");
    const [isPending, startTransition] = useTransition();
    const [isLoading, setIsLoading] = useState(true);
    const [user] = useAtom(userAtom);

    const fetchPosts = useCallback(async () => {
        if (!feed) return;

        setIsLoading(true);
        startTransition(async () => {
            try {
                const newPosts = await getPostsAction(feed._id, circle._id, 20, 0, sorting);
                setPosts(newPosts);
            } finally {
                setIsLoading(false);
            }
        });
    }, [feed, sorting, circle._id]);

    useEffect(() => {
        async function fetchInitialData() {
            const defaultFeed = await getFeedByHandleAction(circle?._id, "default");
            if (defaultFeed) {
                setFeed(defaultFeed);
                const searchParams = await searchParamsProp;
                // With the sort tabs hidden, always "new": a leftover ?sort=top in a link can't pick
                // an order nobody can see or change back.
                const initialSort = SHOW_NOTICEBOARD_SORT_TABS
                    ? (searchParams?.sort as SortingOptions) || "new"
                    : "new";
                setSorting(initialSort);
                setIsLoading(true);
            }
            setFeedChecked(true);
        }
        fetchInitialData();
    }, [circle, searchParamsProp]);

    useEffect(() => {
        fetchPosts();
    }, [fetchPosts]);

    const handleFilterChange = (filter: string) => {
        setSorting(filter as SortingOptions);
    };

    if (!feed) {
        return (
            <div className="flex flex-1 items-center justify-center">
                <div className="text-sm text-gray-500">{feedChecked ? "Nothing to show here." : "Feed loading…"}</div>
            </div>
        );
    }

    return (
        <div className="flex flex-1 justify-center overflow-hidden">
            <div className="mb-4 mt-2 flex w-full max-w-[1280px] flex-col items-center md:ml-4 md:mr-4">
                <FeedComponent
                    posts={posts}
                    feed={feed}
                    circle={circle}
                    defaultSort={sorting}
                    onFilterChange={handleFilterChange}
                    isLoading={isLoading}
                    viewMode="grid"
                />
            </div>
        </div>
    );
}
