import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { Workflow } from "@/types/workflow";

export async function POST(request: Request) {
    try {
        const { baseUrl, prompt, images, imageCount, clientId } = await request.json();

        if (!baseUrl || !prompt) {
            return NextResponse.json({ error: "Missing baseUrl or prompt" }, { status: 400 });
        }

        // Load workflow JSON
        const workflowPath = path.join(process.cwd(), "flux 2 klein 9b.json");
        const workflowData = fs.readFileSync(workflowPath, "utf-8");
        const workflow: Workflow = JSON.parse(workflowData);

        // Dynamic Injection
        // Portrait 1 (Node 148)
        if (images.portrait1 && workflow["148"]) {
            workflow["148"].inputs.image = images.portrait1;
        }
        // Portrait 2 (Node 149)
        if (images.portrait2 && workflow["149"]) {
            workflow["149"].inputs.image = images.portrait2;
        }
        // Style/Background (Node 162)
        if (images.style && workflow["162"]) {
            workflow["162"].inputs.image = images.style;
        }
        // Prompt (Node 156)
        if (workflow["156"]) {
            workflow["156"].inputs.prompt = prompt;
            workflow["156"].inputs.max_images_allowed = String(imageCount ?? 2);
        }
        // Randomize Seed (Node 102)
        if (workflow["102"]) {
            workflow["102"].inputs.noise_seed = Math.floor(Math.random() * 1000000000000000);
        }

        const comfyResponse = await fetch(`${baseUrl}/prompt`, {
            method: "POST",
            body: JSON.stringify({
                prompt: workflow,
                client_id: clientId
            }),
            headers: {
                "Content-Type": "application/json",
            },
        });

        if (!comfyResponse.ok) {
            const errorText = await comfyResponse.text();
            throw new Error(`ComfyUI prompt failed: ${errorText}`);
        }

        const data = await comfyResponse.json();
        return NextResponse.json(data);
    } catch (error: any) {
        console.error("Generate Error:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
