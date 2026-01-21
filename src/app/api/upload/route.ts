import { NextResponse } from "next/server";

export async function POST(request: Request) {
    try {
        const formData = await request.formData();
        const file = formData.get("file") as File;
        const baseUrl = formData.get("baseUrl") as string;

        if (!file || !baseUrl) {
            return NextResponse.json({ error: "Missing file or baseUrl" }, { status: 400 });
        }

        const comfyFormData = new FormData();
        comfyFormData.append("image", file);

        const comfyResponse = await fetch(`${baseUrl}/upload/image`, {
            method: "POST",
            body: comfyFormData,
        });

        if (!comfyResponse.ok) {
            throw new Error(`ComfyUI upload failed: ${comfyResponse.statusText}`);
        }

        const data = await comfyResponse.json();
        return NextResponse.json(data);
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
