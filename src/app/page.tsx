"use client";

import React, { useState, useCallback } from "react";
import {
    Upload,
    Settings as SettingsIcon,
    Play,
    Loader2,
    Image as ImageIcon,
    ChevronDown,
    ChevronUp,
    RefreshCw,
    X
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

// Components
const Card = ({ children, className }: { children: React.ReactNode; className?: string }) => (
    <div className={cn("bg-zinc-900/50 border border-zinc-800 rounded-xl overflow-hidden backdrop-blur-sm", className)}>
        {children}
    </div>
);

const Button = ({
    children,
    onClick,
    disabled,
    variant = "primary",
    className,
    loading
}: {
    children: React.ReactNode;
    onClick?: () => void;
    disabled?: boolean;
    variant?: "primary" | "secondary" | "ghost";
    className?: string;
    loading?: boolean;
}) => {
    const variants = {
        primary: "bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50",
        secondary: "bg-zinc-800 hover:bg-zinc-700 text-zinc-100 disabled:opacity-50",
        ghost: "bg-transparent hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100",
    };

    return (
        <button
            onClick={onClick}
            disabled={disabled || loading}
            className={cn(
                "px-4 py-2 rounded-lg font-medium transition-all flex items-center justify-center gap-2",
                variants[variant],
                className
            )}
        >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {children}
        </button>
    );
};

const ImageUploader = ({
    label,
    id,
    onUpload,
    currentImage
}: {
    label: string;
    id: string;
    onUpload: (filename: string) => void;
    currentImage?: string;
}) => {
    const [isUploading, setIsUploading] = useState(false);
    const [preview, setPreview] = useState<string | null>(null);

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Local preview
        const reader = new FileReader();
        reader.onloadend = () => setPreview(reader.result as string);
        reader.readAsDataURL(file);

        setIsUploading(true);
        try {
            const formData = new FormData();
            formData.append("file", file);
            // We'll get baseUrl from state in parent
            const baseUrl = localStorage.getItem("comfy-url") || "http://127.0.0.1:8188";
            formData.append("baseUrl", baseUrl);

            const res = await fetch("/api/upload", {
                method: "POST",
                body: formData,
            });

            if (!res.ok) throw new Error("Upload failed");
            const data = await res.json();
            onUpload(data.name); // data.name is what ComfyUI returns
        } catch (err) {
            console.error(err);
            alert("Failed to upload image");
        } finally {
            setIsUploading(false);
        }
    };

    return (
        <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-400 px-1">{label}</label>
            <div
                className={cn(
                    "relative aspect-[3/4] rounded-xl border-2 border-dashed border-zinc-800 bg-zinc-900/30 flex flex-col items-center justify-center cursor-pointer hover:border-zinc-700 transition-colors group overflow-hidden",
                    preview && "border-solid"
                )}
            >
                {preview ? (
                    <div className="w-full h-full p-2 flex items-center justify-center bg-zinc-950/50">
                        <img src={preview} alt={label} className="max-w-full max-h-full object-contain" />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                            <Upload className="text-white w-8 h-8" />
                        </div>
                    </div>
                ) : (
                    <div className="flex flex-col items-center gap-2 text-zinc-500 group-hover:text-zinc-400">
                        <Upload className="w-8 h-8" />
                        <span className="text-xs">Click to upload</span>
                    </div>
                )}

                {isUploading && (
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center">
                        <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
                    </div>
                )}

                <input
                    type="file"
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    onChange={handleFileChange}
                    accept="image/*"
                />
            </div>
        </div>
    );
};

const NODE_LABELS: Record<string, string> = {
    "103": "Loading Flux",
    "105": "Loading VAE",
    "150": "Loading CLIP",
    "156": "Encoding Prompt",
    "100": "Generating Image",
    "101": "Decoding Image",
    "164": "Saving Image",
    "148": "Loading Portrait 1",
    "149": "Loading Portrait 2",
    "162": "Loading Style",
    "115": "Processing Image 1",
    "133": "Processing Image 2",
    "163": "Processing Style",
};

export default function Dashboard() {
    const [baseUrl, setBaseUrl] = useState("http://127.0.0.1:8188");
    const [showSettings, setShowSettings] = useState(false);
    const [prompt, setPrompt] = useState("the men are having campfire together at night");
    const [imageCount, setImageCount] = useState(2);
    const [images, setImages] = useState<{
        portrait1?: string;
        portrait2?: string;
        style?: string;
    }>({});
    const [isGenerating, setIsGenerating] = useState(false);
    const [resultImage, setResultImage] = useState<string | null>(null);
    const [status, setStatus] = useState<string>("");
    const [progress, setProgress] = useState(0);
    const [preview, setPreview] = useState<string | null>(null);
    const [selectedImage, setSelectedImage] = useState<any | null>(null);
    const [clientId] = useState(() => Math.random().toString(36).substring(7));
    const [gallery, setGallery] = useState<any[]>([]);

    const fetchSettings = async () => {
        try {
            const res = await fetch("/api/settings");
            const data = await res.json();
            if (data.baseUrl) setBaseUrl(data.baseUrl);
        } catch (err) {
            console.error("Failed to fetch settings:", err);
        }
    };

    const updateSettings = async (url: string) => {
        setBaseUrl(url);
        try {
            await fetch("/api/settings", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ baseUrl: url })
            });
        } catch (err) {
            console.error("Failed to update settings:", err);
        }
    };

    const fetchGallery = async () => {
        const res = await fetch("/api/gallery");
        const data = await res.json();
        setGallery(data);
    };

    const saveToGallery = async (url: string) => {
        const res = await fetch("/api/gallery", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ url, prompt })
        });
        const data = await res.json();
        setGallery(data);
    };

    const removeFromGallery = async (id: string) => {
        const res = await fetch("/api/gallery", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id })
        });
        const data = await res.json();
        setGallery(data);
    };

    React.useEffect(() => {
        fetchSettings();
        fetchGallery();
    }, []);

    const handleGenerate = async () => {
        if (!prompt) return;

        setIsGenerating(true);
        setResultImage(null);
        setPreview(null);
        setStatus("Starting...");
        setProgress(0);

        // Establish SSE Connection
        const eventSource = new EventSource(`/api/events?baseUrl=${encodeURIComponent(baseUrl)}&clientId=${clientId}`);

        eventSource.onmessage = (event) => {
            const data = JSON.parse(event.data);

            if (data.type === "executing") {
                const node = data.data.node;
                if (node === "100") setPreview(null); // Reset preview when starting generation node
                if (node) {
                    setStatus(NODE_LABELS[node] || `Running node ${node}...`);
                } else {
                    // node is null when flow finishes
                    setStatus("Finishing up...");
                }
            } else if (data.type === "progress") {
                const { value, max } = data.data;
                setProgress(Math.round((value / max) * 100));
            } else if (data.type === "preview") {
                setPreview(data.data);
            }
        };

        try {
            const res = await fetch("/api/generate", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    baseUrl,
                    prompt,
                    images,
                    imageCount,
                    clientId
                })
            });

            if (!res.ok) throw new Error("Generation failed to start");
            const { prompt_id } = await res.json();

            // Polling for final image
            const poll = async () => {
                const statusRes = await fetch(`/api/status?prompt_id=${prompt_id}&baseUrl=${encodeURIComponent(baseUrl)}`);
                const data = await statusRes.json();

                if (data.status === "completed") {
                    setResultImage(data.output);
                    saveToGallery(data.output); // Save to persistent gallery
                    setIsGenerating(false);
                    setStatus("");
                    setProgress(0);
                    eventSource.close();
                } else if (data.status === "failed") {
                    eventSource.close();
                    throw new Error(data.error || "Generation failed");
                } else {
                    setTimeout(poll, 2000);
                }
            };

            poll();
        } catch (err: any) {
            console.error(err);
            alert(err.message);
            setIsGenerating(false);
            setStatus("");
            setProgress(0);
            eventSource.close();
        }
    };

    return (
        <main className="min-h-screen p-6 md:p-12 lg:p-20 flex flex-col items-center max-w-7xl mx-auto">
            {/* Header & Settings */}
            <header className="w-full flex justify-between items-center mb-12">
                <div className="space-y-1">
                    <h1 className="text-3xl font-bold tracking-tight text-zinc-100">ComfyFlux</h1>
                    <p className="text-zinc-500 text-sm">Experimental image generation workflow</p>
                </div>

                <div className="relative">
                    <Button
                        variant="ghost"
                        onClick={() => setShowSettings(!showSettings)}
                        className={cn(showSettings && "bg-zinc-800 text-zinc-100")}
                    >
                        <SettingsIcon className="w-5 h-5" />
                        {showSettings ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </Button>

                    <AnimatePresence>
                        {showSettings && (
                            <motion.div
                                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                className="absolute right-0 mt-2 w-80 z-50"
                            >
                                <Card className="p-4 shadow-2xl ring-1 ring-zinc-800">
                                    <div className="space-y-4">
                                        <h3 className="font-semibold text-zinc-200">Settings</h3>
                                        <div className="space-y-2">
                                            <label className="text-xs text-zinc-500 uppercase tracking-wider font-bold">ComfyUI Base URL</label>
                                            <input
                                                type="text"
                                                value={baseUrl}
                                                onChange={(e) => updateSettings(e.target.value)}
                                                placeholder="http://127.0.0.1:8188"
                                                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 text-zinc-100"
                                            />
                                        </div>
                                    </div>
                                </Card>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </header>

            {/* Main Grid */}
            <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-12">
                {/* Inputs */}
                <div className="lg:col-span-7 space-y-8">
                    {/* Slider for Image Count */}
                    <div className="space-y-4 bg-zinc-900/30 border border-zinc-800 rounded-xl p-4">
                        <div className="flex justify-between items-center">
                            <label className="text-sm font-medium text-zinc-400">Images for Generation</label>
                            <span className="text-indigo-400 font-bold text-lg">{imageCount}</span>
                        </div>
                        <input
                            type="range"
                            min="0"
                            max="3"
                            step="1"
                            value={imageCount}
                            onChange={(e) => setImageCount(parseInt(e.target.value))}
                            className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                        />
                        <div className="flex justify-between text-[10px] text-zinc-600 font-bold px-1">
                            <span>0</span>
                            <span>1</span>
                            <span>2</span>
                            <span>3</span>
                        </div>
                    </div>

                    {/* Uploaders */}
                    <div className={cn(
                        "grid gap-4",
                        imageCount === 1 ? "grid-cols-1 max-w-sm mx-auto" :
                            imageCount === 2 ? "grid-cols-2" :
                                "grid-cols-3"
                    )}>
                        {imageCount >= 1 && (
                            <ImageUploader
                                label="First Portrait"
                                id="portrait1"
                                onUpload={(n) => setImages(prev => ({ ...prev, portrait1: n }))}
                            />
                        )}
                        {imageCount >= 2 && (
                            <ImageUploader
                                label="Second Portrait"
                                id="portrait2"
                                onUpload={(n) => setImages(prev => ({ ...prev, portrait2: n }))}
                            />
                        )}
                        {imageCount >= 3 && (
                            <ImageUploader
                                label="Style/BG"
                                id="style"
                                onUpload={(n) => setImages(prev => ({ ...prev, style: n }))}
                            />
                        )}
                        {imageCount === 0 && (
                            <div className="col-span-full py-12 text-center text-zinc-600 border-2 border-dashed border-zinc-800 rounded-xl">
                                Only prompt-based generation enabled
                            </div>
                        )}
                    </div>

                    {/* Prompt Area */}
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-zinc-400 px-1">Prompt</label>
                            <textarea
                                value={prompt}
                                onChange={(e) => setPrompt(e.target.value)}
                                className="w-full h-40 bg-zinc-900/30 border border-zinc-800 rounded-xl p-4 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none placeholder:text-zinc-600"
                                placeholder="Describe the desired result..."
                            />
                        </div>

                        <Button
                            onClick={handleGenerate}
                            className="w-full py-4 text-lg shadow-lg shadow-indigo-600/10"
                            loading={isGenerating}
                        >
                            {!isGenerating && <Play className="w-5 h-5 fill-current" />}
                            {isGenerating ? status : "Generate Image"}
                        </Button>
                    </div>
                </div>

                {/* Output */}
                <div className="lg:col-span-5 flex flex-col gap-4">
                    <label className="text-sm font-medium text-zinc-400 px-1">Result</label>
                    <div className="flex-1 min-h-[400px]">
                        <Card className="h-full flex flex-col items-center justify-center p-8 text-center relative aspect-square lg:aspect-auto">
                            {resultImage ? (
                                <div className="relative group w-full h-full">
                                    <img
                                        src={resultImage}
                                        alt="Generated output"
                                        className="w-full h-full object-contain rounded-lg"
                                    />
                                    <a
                                        href={resultImage}
                                        download="generated.png"
                                        className="absolute top-4 right-4 bg-black/50 backdrop-blur-md p-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                                    >
                                        <RefreshCw className="w-5 h-5 text-white" />
                                    </a>
                                </div>
                            ) : isGenerating ? (
                                <div className="space-y-6 w-full max-w-xs flex flex-col items-center">
                                    {preview && (
                                        <motion.div
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            className="w-full flex-1 flex items-center justify-center rounded-lg overflow-hidden border border-zinc-800 bg-black/20 mb-4 min-h-[200px]"
                                        >
                                            <img src={preview} alt="Live preview" className="max-w-full max-h-full object-contain" />
                                        </motion.div>
                                    )}
                                    <div className="space-y-4 w-full">
                                        <div className="relative h-2 w-full bg-zinc-800 rounded-full overflow-hidden">
                                            <motion.div
                                                initial={{ width: 0 }}
                                                animate={{ width: `${progress > 0 ? progress : 10}%` }}
                                                className="absolute inset-y-0 left-0 bg-indigo-500 shadow-[0_0_15px_rgba(99,102,241,0.5)]"
                                            />
                                        </div>
                                        <div className="flex justify-between items-center text-[10px] uppercase tracking-widest font-bold text-zinc-500">
                                            <span>Progress</span>
                                            <span className="text-zinc-300">{progress}%</span>
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <p className="text-zinc-100 font-medium text-lg flex items-center justify-center gap-3">
                                            <Loader2 className="w-5 h-5 animate-spin text-indigo-500" />
                                            {status || "Processing..."}
                                        </p>
                                        <p className="text-sm text-zinc-500">Flux is crafting your masterpiece</p>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-4 text-zinc-500">
                                    <div className="p-4 bg-zinc-800/30 rounded-full w-fit mx-auto border border-zinc-700/50">
                                        <ImageIcon className="w-10 h-10" />
                                    </div>
                                    <p className="text-sm max-w-[200px]">Upload images and write a prompt to start generating.</p>
                                </div>
                            )}
                        </Card>
                    </div>
                </div>
            </div>

            {/* Gallery Section */}
            {gallery.length > 0 && (
                <div className="w-full mt-24 space-y-8">
                    <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
                        <h2 className="text-2xl font-bold text-zinc-100 flex items-center gap-2">
                            <ImageIcon className="w-6 h-6 text-indigo-500" />
                            Your Artifacts
                        </h2>
                        <span className="text-zinc-500 text-sm font-medium uppercase tracking-widest">{gallery.length} Images</span>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
                        {gallery.map((img) => (
                            <div
                                className="group relative aspect-square rounded-xl overflow-hidden bg-zinc-900 border border-zinc-800 cursor-zoom-in"
                                onClick={() => setSelectedImage(img)}
                            >
                                <img src={img.url} alt={img.prompt || "Generated image"} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />

                                {/* Overlay */}
                                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-4 flex flex-col justify-end gap-2">
                                    <p className="text-xs text-zinc-100 line-clamp-2">{img.prompt}</p>
                                    <div className="flex gap-2">
                                        <a
                                            href={img.url}
                                            download={`generated-${img.id}.png`}
                                            onClick={(e) => e.stopPropagation()}
                                            className="flex-1 bg-zinc-100 text-zinc-900 text-[10px] font-bold py-1.5 rounded flex items-center justify-center gap-1 hover:bg-white"
                                        >
                                            Download
                                        </a>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                removeFromGallery(img.id);
                                            }}
                                            className="p-1.5 bg-red-500/20 text-red-500 rounded hover:bg-red-500 hover:text-white transition-colors"
                                        >
                                            <RefreshCw className="w-3.5 h-3.5 rotate-45" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Image Viewer Modal */}
            <AnimatePresence>
                {selectedImage && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-xl flex items-center justify-center p-4 md:p-12"
                        onClick={() => setSelectedImage(null)}
                    >
                        <motion.button
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            onClick={() => setSelectedImage(null)}
                            className="absolute top-4 right-4 md:top-8 md:right-8 p-4 bg-zinc-800/80 text-zinc-100 rounded-full hover:bg-zinc-700 transition-colors z-[110] backdrop-blur-md border border-zinc-700 shadow-xl"
                        >
                            <X className="w-6 h-6" />
                        </motion.button>

                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            className="relative w-full h-full flex flex-col items-center justify-center gap-8"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="flex-1 w-full flex items-center justify-center">
                                <img
                                    src={selectedImage.url}
                                    alt={selectedImage.prompt}
                                    className="max-w-full max-h-full object-contain shadow-2xl rounded-lg"
                                />
                            </div>

                            <div className="w-full max-w-3xl space-y-4 bg-zinc-900/50 backdrop-blur-md p-6 rounded-2xl border border-zinc-800">
                                <div className="flex items-center justify-between">
                                    <p className="text-zinc-100 font-medium">{selectedImage.prompt}</p>
                                    <a
                                        href={selectedImage.url}
                                        download={`artifact-${selectedImage.id}.png`}
                                        className="px-6 py-2 bg-indigo-500 hover:bg-indigo-600 text-white font-bold rounded-lg transition-colors flex items-center gap-2"
                                    >
                                        Download Raw
                                    </a>
                                </div>
                                <p className="text-xs text-zinc-500 uppercase tracking-widest">Captured on {new Date(selectedImage.timestamp).toLocaleString()}</p>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            <footer className="mt-20 text-zinc-600 text-[10px] uppercase tracking-[0.2em] font-bold">
                ComfyUI Next.js Proxy v1.0
            </footer>
        </main>
    );
}
