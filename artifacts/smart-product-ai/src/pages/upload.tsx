import { useState, useRef, ChangeEvent, DragEvent } from "react";
import { useLocation } from "wouter";
import { UploadCloud, Image as ImageIcon, Loader2, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function UploadPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileSelect = (selectedFile: File | null) => {
    if (!selectedFile) return;
    
    if (!selectedFile.type.startsWith("image/")) {
      toast({
        title: "Invalid file type",
        description: "Please select an image file (JPEG, PNG, etc).",
        variant: "destructive"
      });
      return;
    }

    setFile(selectedFile);
    
    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreviewUrl(e.target?.result as string);
    };
    reader.readAsDataURL(selectedFile);
  };

  const onDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const onFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFileSelect(e.target.files[0]);
    }
  };

  const clearSelection = () => {
    setFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleAnalyze = async () => {
    if (!file) return;

    setIsUploading(true);
    
    try {
      const formData = new FormData();
      formData.append("image", file);
      
      const res = await fetch("/api/upload", { 
        method: "POST", 
        body: formData 
      });
      
      if (!res.ok) {
        throw new Error(await res.text() || "Failed to upload and analyze image");
      }
      
      const product = await res.json();
      
      toast({
        title: "Analysis complete",
        description: "Product information extracted successfully.",
      });
      
      // Navigate to product detail
      setLocation(`/products/${product.id}`);
      
    } catch (error) {
      console.error(error);
      toast({
        title: "Upload failed",
        description: error instanceof Error ? error.message : "An unexpected error occurred.",
        variant: "destructive"
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto w-full space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Analyze Product</h1>
        <p className="text-muted-foreground mt-2">Upload a product image to let AI automatically generate the listing details.</p>
      </div>

      <Card className="border-2 border-dashed overflow-hidden">
        <CardContent className="p-0">
          {!file ? (
            <div 
              className={`p-16 flex flex-col items-center justify-center text-center transition-colors ${
                isDragging ? "bg-primary/5 border-primary bg-muted/50" : "hover:bg-muted/30 bg-muted/10"
              }`}
              onDragOver={onDragOver}
              onDragLeave={onDragLeave}
              onDrop={onDrop}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              data-testid="upload-dropzone"
            >
              <div className="w-16 h-16 mb-4 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                <UploadCloud className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Click or drag image to upload</h3>
              <p className="text-sm text-muted-foreground max-w-sm mb-6">
                Supported formats: JPEG, PNG, WEBP. Max file size: 5MB.
              </p>
              <Button type="button" variant="outline" data-testid="button-browse-files">Browse Files</Button>
            </div>
          ) : (
            <div className="p-6 flex flex-col items-center">
              <div className="relative w-full max-w-md aspect-[4/3] rounded-lg overflow-hidden border bg-muted flex items-center justify-center mb-6 shadow-md">
                {previewUrl ? (
                  <img src={previewUrl} alt="Preview" className="w-full h-full object-contain" />
                ) : (
                  <ImageIcon className="w-12 h-12 text-muted-foreground opacity-20" />
                )}
                <Button 
                  type="button"
                  variant="destructive" 
                  size="icon" 
                  className="absolute top-2 right-2 rounded-full w-8 h-8 opacity-80 hover:opacity-100 shadow-sm"
                  onClick={clearSelection}
                  disabled={isUploading}
                  data-testid="button-clear-selection"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
              
              <div className="text-center mb-8">
                <p className="font-medium text-foreground">{file.name}</p>
                <p className="text-xs text-muted-foreground mt-1">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
              </div>
              
              <Button 
                onClick={handleAnalyze} 
                disabled={isUploading} 
                className="w-full max-w-sm h-12 text-lg relative overflow-hidden group"
                data-testid="button-start-analysis"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Analyzing with AI...
                    <div className="absolute inset-0 bg-white/20 w-full animate-[shimmer_2s_infinite]" style={{ transform: 'translateX(-100%)' }} />
                  </>
                ) : (
                  <>
                    <UploadCloud className="mr-2 h-5 w-5" />
                    Extract Product Data
                  </>
                )}
              </Button>
            </div>
          )}
          
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={onFileChange} 
            accept="image/*" 
            className="hidden" 
            data-testid="input-file-hidden"
          />
        </CardContent>
      </Card>
      
      {isUploading && (
        <div className="text-center p-8 text-muted-foreground animate-pulse">
          <p>Google Gemini is analyzing your image.</p>
          <p className="text-sm mt-2">Identifying objects, reading labels, and determining category...</p>
        </div>
      )}
    </div>
  );
}