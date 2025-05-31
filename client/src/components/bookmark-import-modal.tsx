import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Upload, FileText, CheckCircle, AlertCircle, Info } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface BookmarkImportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface ImportStats {
  total: number;
  imported: number;
  skipped: number;
  errors: number;
  duplicates: number;
}

export function BookmarkImportModal({ open, onOpenChange }: BookmarkImportModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [importStats, setImportStats] = useState<ImportStats | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const importMutation = useMutation({
    mutationFn: async (htmlContent: string) => {
      return apiRequest("/api/import/bookmarks", {
        method: "POST",
        body: JSON.stringify({ htmlContent }),
      });
    },
    onSuccess: (data) => {
      setImportStats(data.stats);
      queryClient.invalidateQueries({ queryKey: ["/api/knowledge-items"] });
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      queryClient.invalidateQueries({ queryKey: ["/api/knowledge-items/stats"] });
      
      toast({
        title: "Bookmarks Imported Successfully",
        description: `Imported ${data.stats.imported} out of ${data.stats.total} bookmarks`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Import Failed",
        description: error.message || "Failed to import bookmarks",
        variant: "destructive",
      });
    },
  });

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
      if (!selectedFile.name.toLowerCase().endsWith('.html')) {
        toast({
          title: "Invalid File Type",
          description: "Please select an HTML bookmark file",
          variant: "destructive",
        });
        return;
      }
      setFile(selectedFile);
      setImportStats(null);
    }
  };

  const handleImport = async () => {
    if (!file) return;

    try {
      const htmlContent = await file.text();
      importMutation.mutate(htmlContent);
    } catch (error) {
      toast({
        title: "File Read Error",
        description: "Failed to read the bookmark file",
        variant: "destructive",
      });
    }
  };

  const handleClose = () => {
    setFile(null);
    setImportStats(null);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Import Bookmarks
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Instructions */}
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              Upload an HTML bookmark file exported from your browser (Chrome, Firefox, Safari, etc.)
              or bookmark managers like Raindrop.io. Your bookmarks will be automatically categorized
              and added to your knowledge base.
            </AlertDescription>
          </Alert>

          {/* File Upload */}
          <div className="space-y-3">
            <label htmlFor="bookmark-file" className="text-sm font-medium">
              Select Bookmark File
            </label>
            <Input
              id="bookmark-file"
              type="file"
              accept=".html,.htm"
              onChange={handleFileSelect}
              disabled={importMutation.isPending}
              className="file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
            />
            
            {file && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <FileText className="h-4 w-4" />
                <span>{file.name}</span>
                <span className="text-gray-400">
                  ({(file.size / 1024).toFixed(1)} KB)
                </span>
              </div>
            )}
          </div>

          {/* Progress */}
          {importMutation.isPending && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>Importing bookmarks...</span>
              </div>
              <Progress className="w-full" />
            </div>
          )}

          {/* Results */}
          {importStats && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-green-600">
                <CheckCircle className="h-4 w-4" />
                <span className="font-medium">Import Complete</span>
              </div>
              
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="bg-blue-50 p-3 rounded-lg">
                  <div className="font-medium text-blue-700">Total Found</div>
                  <div className="text-2xl font-bold text-blue-600">{importStats.total}</div>
                </div>
                <div className="bg-green-50 p-3 rounded-lg">
                  <div className="font-medium text-green-700">Imported</div>
                  <div className="text-2xl font-bold text-green-600">{importStats.imported}</div>
                </div>
                <div className="bg-yellow-50 p-3 rounded-lg">
                  <div className="font-medium text-yellow-700">Duplicates</div>
                  <div className="text-2xl font-bold text-yellow-600">{importStats.duplicates}</div>
                </div>
                <div className="bg-red-50 p-3 rounded-lg">
                  <div className="font-medium text-red-700">Errors</div>
                  <div className="text-2xl font-bold text-red-600">{importStats.errors}</div>
                </div>
              </div>

              {importStats.errors > 0 && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    Some bookmarks could not be imported. Check the server logs for details.
                  </AlertDescription>
                </Alert>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={handleClose}>
              {importStats ? "Close" : "Cancel"}
            </Button>
            {!importStats && (
              <Button 
                onClick={handleImport}
                disabled={!file || importMutation.isPending}
                className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
              >
                {importMutation.isPending ? "Importing..." : "Import Bookmarks"}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}