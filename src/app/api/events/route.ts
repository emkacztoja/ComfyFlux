import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const baseUrl = searchParams.get("baseUrl");
    const clientId = searchParams.get("clientId") || Math.random().toString(36).substring(7);

    if (!baseUrl) {
        return new Response("Missing baseUrl", { status: 400 });
    }

    // Convert http:// to ws://
    const wsUrl = baseUrl.replace(/^http/, "ws") + `/ws?clientId=${clientId}`;

    const stream = new ReadableStream({
        async start(controller) {
            const ws = new WebSocket(wsUrl);
            const encoder = new TextEncoder();

            ws.onmessage = async (event) => {
                try {
                    if (typeof event.data === "string") {
                        const data = JSON.parse(event.data);
                        // We only care about progress and executing events
                        if (["progress", "executing", "status"].includes(data.type)) {
                            controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
                        }
                    } else {
                        // Binary data - preview image
                        // Skip first 8 bytes (ComfyUI specific header)
                        const buffer = event.data instanceof Blob ? await event.data.arrayBuffer() : event.data;
                        const previewData = buffer.slice(8);
                        const base64 = Buffer.from(previewData).toString("base64");
                        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "preview", data: `data:image/jpeg;base64,${base64}` })}\n\n`));
                    }
                } catch (e) {
                    console.error("WS Message Error:", e);
                }
            };

            ws.onclose = () => {
                try {
                    controller.close();
                } catch (e) {
                    // Ignore "Controller is already closed" errors
                }
            };

            ws.onerror = (error) => {
                console.error("WS Error:", error);
                controller.error(error);
            };

            // Handle stream cancellation
            request.signal.addEventListener("abort", () => {
                ws.close();
            });
        },
    });

    return new Response(stream, {
        headers: {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
        },
    });
}
