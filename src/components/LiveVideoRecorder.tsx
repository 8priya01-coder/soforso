import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Video, Square, Play, X, Send } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/config/supabase";

const pickSupportedMime = (candidates: string[]) => {
  for (const m of candidates) {
    if ((window as any).MediaRecorder && MediaRecorder.isTypeSupported(m)) return m;
  }
  return candidates[candidates.length - 1];
};

export const LiveVideoRecorder = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [recordedVideo, setRecordedVideo] = useState<string | null>(null);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const [cameraFacing, setCameraFacing] = useState<"user" | "environment">("user");
  const mimeTypeRef = useRef<string>("video/webm");

  const startRecording = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: cameraFacing },
        audio: true,
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      const videoMimes = ["video/webm;codecs=vp9,opus", "video/webm", "video/mp4"]; 
      const chosen = pickSupportedMime(videoMimes);
      mimeTypeRef.current = chosen;
      const mediaRecorder = new MediaRecorder(mediaStream, { mimeType: chosen });
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeTypeRef.current });
        const url = URL.createObjectURL(blob);
        setRecordedBlob(blob);
        setRecordedVideo(url);
        stopStream();
      };

      mediaRecorder.start();
      setIsRecording(true);
      toast.success("Recording started");
    } catch (error) {
      toast.error("Unable to access camera/microphone");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      toast.success("Recording stopped");
    }
  };

  const stopStream = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  };

  const clearVideo = () => {
    if (recordedVideo) {
      URL.revokeObjectURL(recordedVideo);
    }
    setRecordedVideo(null);
    toast.info("Video cleared");
  };

  const submitVideo = async () => {
    if (!recordedBlob) {
      toast.error("No video to upload");
      return;
    }
    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !session?.user) {
        toast.error("You must be logged in to upload");
        return;
      }
      const isMp4 = mimeTypeRef.current.includes("mp4");
      const ext = isMp4 ? "mp4" : "webm";
      const contentType = isMp4 ? "video/mp4" : "video/webm";
      const fileName = `video-${Date.now()}.${ext}`;
      const path = `videos/${session.user.id}/${fileName}`;
      const { error: uploadError } = await supabase.storage
        .from("media")
        .upload(path, recordedBlob, { contentType });
      if (uploadError) {
        toast.error(`Upload failed: ${uploadError.message}`);
        return;
      }
      const { data: publicData } = supabase.storage.from("media").getPublicUrl(path);
      const publicUrl = publicData?.publicUrl;
      if (!publicUrl) {
        toast.error("Could not get public URL. Make bucket public or use signed URLs.");
        return;
      }
      if (recordedVideo?.startsWith("blob:")) URL.revokeObjectURL(recordedVideo);
      setRecordedVideo(publicUrl);
      setRecordedBlob(null);
      toast.success("Video uploaded!");
    } catch (err: any) {
      toast.error(`Error uploading video: ${err.message || "Unknown error"}`);
    }
  };

  return (
    <Card className="shadow-soft">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Video className="w-6 h-6 text-primary" />
          Live Video Recording
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {!isRecording && !recordedVideo && (
          <>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setCameraFacing(prev => prev === "user" ? "environment" : "user")} className="flex-1">
                Switch Camera ({cameraFacing === "user" ? "Front" : "Back"})
              </Button>
            </div>
            <Button onClick={startRecording} className="w-full mt-2">
              <Play className="w-4 h-4 mr-2" />
              Start Recording
            </Button>
          </>
        )}

        {isRecording && (
          <div className="space-y-4">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full rounded-lg bg-muted"
            />
            <Button onClick={() => { if (mediaRecorderRef.current && isRecording) { mediaRecorderRef.current.stop(); setIsRecording(false); toast.success("Recording stopped"); } }} variant="destructive" className="w-full">
              <Square className="w-4 h-4 mr-2" />
              Stop Recording
            </Button>
          </div>
        )}

        {recordedVideo && (
          <div className="space-y-4">
            <video
              src={recordedVideo}
              controls
              className="w-full rounded-lg bg-muted"
            />
            <div className="flex gap-2">
              <Button onClick={submitVideo} className="flex-1">
                <Send className="w-4 h-4 mr-2" />
                Submit Video
              </Button>
              <Button onClick={() => { if (recordedVideo?.startsWith("blob:")) { URL.revokeObjectURL(recordedVideo); } setRecordedVideo(null); setRecordedBlob(null); }} variant="outline">
                <X className="w-4 h-4 mr-2" />
                Clear
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
