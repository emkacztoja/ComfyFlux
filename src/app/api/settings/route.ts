import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const SETTINGS_FILE = path.join(process.cwd(), "settings.json");

function readSettings() {
    if (!fs.existsSync(SETTINGS_FILE)) {
        return { baseUrl: "http://127.0.0.1:8188" };
    }
    try {
        const data = fs.readFileSync(SETTINGS_FILE, "utf-8");
        return JSON.parse(data);
    } catch (e) {
        return { baseUrl: "http://127.0.0.1:8188" };
    }
}

function writeSettings(settings: any) {
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2));
}

export async function GET() {
    try {
        const settings = readSettings();
        return NextResponse.json(settings);
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const newSettings = await request.json();
        const currentSettings = readSettings();
        const updatedSettings = { ...currentSettings, ...newSettings };
        writeSettings(updatedSettings);
        return NextResponse.json(updatedSettings);
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
