import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const GALLERY_FILE = path.join(process.cwd(), "gallery.json");

function readGallery() {
    if (!fs.existsSync(GALLERY_FILE)) {
        return [];
    }
    const data = fs.readFileSync(GALLERY_FILE, "utf-8");
    return JSON.parse(data);
}

function writeGallery(images: any[]) {
    fs.writeFileSync(GALLERY_FILE, JSON.stringify(images, null, 2));
}

export async function GET() {
    try {
        const gallery = readGallery();
        return NextResponse.json(gallery);
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const image = await request.json();
        const gallery = readGallery();

        // Add new image to the beginning
        const newGallery = [
            {
                ...image,
                id: Math.random().toString(36).substring(7),
                timestamp: new Date().toISOString()
            },
            ...gallery
        ];

        writeGallery(newGallery);
        return NextResponse.json(newGallery);
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function DELETE(request: Request) {
    try {
        const { id } = await request.json();
        const gallery = readGallery();
        const newGallery = gallery.filter((img: any) => img.id !== id);
        writeGallery(newGallery);
        return NextResponse.json(newGallery);
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
