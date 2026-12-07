import { MessageSquareQuote } from "lucide-react";
import { Circle } from "@/models/models";

type ReviewsModuleProps = {
    circle: Circle;
};

// The Reviews tab (reviews, step 3, 2026-12-07). Empty for now: public reviews arrive in step 5.
export default function ReviewsModule({ circle }: ReviewsModuleProps) {
    return (
        <div className="mx-auto max-w-[1100px] px-0 py-0 md:px-4 md:py-6">
            <div
                className="flex flex-col items-center rounded-[15px] bg-muted/20 px-6 py-12 text-center shadow-lg"
                data-testid="reviews-empty"
            >
                <MessageSquareQuote className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
                <h2 className="mt-3 text-base font-semibold text-foreground">No reviews yet</h2>
                <p className="mt-1 max-w-md text-sm text-muted-foreground">
                    Reviews from people who came to {circle.name || "this artist"}&rsquo;s shows will appear here.
                </p>
            </div>
        </div>
    );
}
