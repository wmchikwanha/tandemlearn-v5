import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Download, Trash2, FileText, Image, Video, File } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface Material {
  id: string;
  file_name: string;
  file_path: string;
  file_type: string;
  file_size: number | null;
  uploaded_at: string | null;
}

interface LessonMaterialsListProps {
  lessonId: string;
  canDelete?: boolean;
  refreshTrigger?: number;
}

export const LessonMaterialsList = ({ lessonId, canDelete = false, refreshTrigger = 0 }: LessonMaterialsListProps) => {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    loadMaterials();
  }, [lessonId, refreshTrigger]);

  const loadMaterials = async () => {
    try {
      const { data, error } = await supabase
        .from('lesson_materials')
        .select('*')
        .eq('lesson_id', lessonId)
        .order('uploaded_at', { ascending: false });

      if (error) throw error;
      setMaterials(data || []);
    } catch (error) {
      console.error("Error loading materials:", error);
    } finally {
      setLoading(false);
    }
  };

  const getFileIcon = (type: string) => {
    if (type.startsWith('image/')) return <Image className="h-4 w-4" />;
    if (type.startsWith('video/')) return <Video className="h-4 w-4" />;
    if (type === 'application/pdf') return <FileText className="h-4 w-4" />;
    return <File className="h-4 w-4" />;
  };

  const downloadFile = async (material: Material) => {
    try {
      const { data, error } = await supabase.storage
        .from('lesson_materials')
        .download(material.file_path);

      if (error) throw error;

      const url = URL.createObjectURL(data);
      const a = document.createElement('a');
      a.href = url;
      a.download = material.file_name;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Download error:", error);
      toast({
        title: "Download failed",
        description: "Failed to download file",
        variant: "destructive",
      });
    }
  };

  const deleteMaterial = async (material: Material) => {
    if (!confirm(`Delete ${material.file_name}?`)) return;

    try {
      const { error: storageError } = await supabase.storage
        .from('lesson_materials')
        .remove([material.file_path]);

      if (storageError) throw storageError;

      const { error: dbError } = await supabase
        .from('lesson_materials')
        .delete()
        .eq('id', material.id);

      if (dbError) throw dbError;

      toast({
        title: "Success",
        description: "Material deleted successfully",
      });

      loadMaterials();
    } catch (error) {
      console.error("Delete error:", error);
      toast({
        title: "Delete failed",
        description: "Failed to delete material",
        variant: "destructive",
      });
    }
  };

  if (loading) return <div className="text-sm text-muted-foreground">Loading materials...</div>;

  if (materials.length === 0) {
    return <div className="text-sm text-muted-foreground">No materials uploaded yet</div>;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Lesson Materials</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {materials.map((material) => (
          <div
            key={material.id}
            className="flex items-center justify-between p-3 bg-muted rounded-md hover:bg-muted/80 transition-colors"
          >
            <div className="flex items-center gap-2 flex-1 min-w-0">
              {getFileIcon(material.file_type)}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{material.file_name}</p>
                <p className="text-xs text-muted-foreground">
                  {material.file_size ? `${(material.file_size / 1024 / 1024).toFixed(2)} MB` : 'Unknown size'}
                </p>
              </div>
            </div>
            <div className="flex gap-1 ml-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => downloadFile(material)}
                title="Download"
              >
                <Download className="h-4 w-4" />
              </Button>
              {canDelete && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => deleteMaterial(material)}
                  title="Delete"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
};
