import { NextResponse } from "next/server";

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const promptId = searchParams.get("prompt_id");
        const baseUrl = searchParams.get("baseUrl");

        if (!promptId || !baseUrl) {
            return NextResponse.json({ error: "Missing prompt_id or baseUrl" }, { status: 400 });
        }

        const comfyResponse = await fetch(`${baseUrl}/history/${promptId}`);

        if (!comfyResponse.ok) {
            throw new Error(`ComfyUI history failed: ${comfyResponse.statusText}`);
        }

        const history = await comfyResponse.json();

        // Check if the prompt ID exists in history
        if (history[promptId]) {
            const output = history[promptId].outputs;

            // Look for Node 164 (Save Image) output
            if (output["164"] && output["164"].images) {
                const image = output["164"].images[0];
                const filename = image.filename;
                const subfolder = image.subfolder || "";
                const type = image.type || "output";

                // Construct the URL to view the image
                const imageUrl = `${baseUrl}/view?filename=${filename}&subfolder=${subfolder}&type=${type}`;

                return NextResponse.json({ status: "completed", output: imageUrl });
            }

            return NextResponse.json({ status: "failed", error: "Output not found in history" });
        }

        // If not in history, it might still be running or pending
        // We can't easily distinguish between running and pending via history alone
        // but for the sake of simplicity, we return "pending"
        return NextResponse.json({ status: "pending" });
    } catch (error: any) {
        return NextResponse.json({ status: "failed", error: error.message }, { status: 500 });
    }
}
