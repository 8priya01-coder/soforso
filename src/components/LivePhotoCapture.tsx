import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Camera, X, Send } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/config/supabase";

export const LivePhotoCapture = () => {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [cameraFacing, setCameraFacing] = useState<"user" | "environment">("user");
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: cameraFacing } 
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      toast.success("Camera started");
    } catch (error) {
      toast.error("Unable to access camera");
    }
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext("2d");
      if (context) {
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        context.drawImage(videoRef.current, 0, 0);
        const photoData = canvasRef.current.toDataURL("image/png");
        setCapturedPhoto(photoData);
        stopCamera();
        toast.success("Photo captured successfully");
      }
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  };

  const clearPhoto = () => {
    setCapturedPhoto(null);
    toast.info("Photo cleared");
  };

  const dataUrlToBlob = (dataUrl: string): Blob => {
    const arr = dataUrl.split(",");
    const mimeMatch = arr[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : "image/png";
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    return new Blob([u8arr], { type: mime });
  };

  const uploadPhoto = async () => {
    try {
      if (!capturedPhoto) {
        toast.error("No photo to upload");
        return;
      }

      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) {
        toast.error("Authentication error. Please log in again.");
        return;
      }
      if (!session?.user) {
        toast.error("You must be logged in to upload");
        return;
      }

      const blob = dataUrlToBlob(capturedPhoto);
      const fileName = `photo-${Date.now()}.png`;
      const path = `photos/${session.user.id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("media")
        .upload(path, blob, { contentType: "image/png" });

      if (uploadError) {
        toast.error(`Upload failed: ${uploadError.message}`);
        return;
      }

      const { data: publicData } = supabase.storage
        .from("media")
        .getPublicUrl(path);

      if (!publicData?.publicUrl) {
        toast.error("Could not retrieve public URL. Ensure bucket is public or use signed URLs.");
        return;
      }

      setCapturedPhoto(publicData.publicUrl);
      toast.success("Photo uploaded successfully!");
    } catch (err: any) {
      toast.error(`Error uploading photo: ${err.message || "Unknown error"}`);
    }
  };

  const submitPhoto = async () => {
    // Upload to Supabase Storage and then clear local reference
    await uploadPhoto();
    // Keep the preview using the public URL set above
  };

  return (
    <Card className="shadow-soft">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Camera className="w-6 h-6 text-primary" />
          Live Photo Capture
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {!stream && !capturedPhoto && (
          <>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setCameraFacing(prev => prev === "user" ? "environment" : "user")} className="flex-1">
                Switch Camera ({cameraFacing === "user" ? "Front" : "Back"})
              </Button>
            </div>
            <Button onClick={startCamera} className="w-full mt-2">
              <Camera className="w-4 h-4 mr-2" />
              Start Camera
            </Button>
          </>
        )}

        {stream && (
          <div className="space-y-4">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full rounded-lg bg-muted"
            />
            <div className="flex gap-2">
              <Button onClick={capturePhoto} className="flex-1">
                Capture Photo
              </Button>
              <Button onClick={stopCamera} variant="outline">
                Cancel
              </Button>
            </div>
          </div>
        )}

        {capturedPhoto && (
          <div className="space-y-4">
            <img src={capturedPhoto} alt="Captured" className="w-full rounded-lg" />
            <div className="flex gap-2">
              <Button onClick={submitPhoto} className="flex-1">
                <Send className="w-4 h-4 mr-2" />
                Upload Photo
              </Button>
              <Button onClick={clearPhoto} variant="outline">
                <X className="w-4 h-4 mr-2" />
                Clear
              </Button>
            </div>
          </div>
        )}

        <canvas ref={canvasRef} className="hidden" />
      </CardContent>
    </Card>
  );
};
