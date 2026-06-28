import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { format } from "date-fns";
import { ArrowLeft, Save, Trash2, Edit2, Info, Loader2, Sparkles } from "lucide-react";
import { queryClient } from "@/lib/queryClient";
import { 
  useGetProduct, 
  useUpdateProduct, 
  useDeleteProduct,
  getGetProductQueryKey,
  getListProductsQueryKey,
  getGetDashboardStatsQueryKey
} from "@workspace/api-client-react";

import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const formSchema = z.object({
  productName: z.string().min(1, "Product name is required"),
  category: z.string().min(1, "Category is required"),
  description: z.string().min(1, "Description is required"),
});

export default function ProductDetail() {
  const params = useParams();
  const id = parseInt(params.id || "0", 10);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const [isEditing, setIsEditing] = useState(false);

  const { data: product, isLoading, isError } = useGetProduct(id);
  const updateMutation = useUpdateProduct();
  const deleteMutation = useDeleteProduct();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      productName: "",
      category: "",
      description: "",
    },
  });

  useEffect(() => {
    if (product) {
      form.reset({
        productName: product.productName,
        category: product.category,
        description: product.description,
      });
    }
  }, [product, form]);

  if (isError) {
    return (
      <div className="p-12 text-center">
        <h2 className="text-2xl font-bold text-destructive mb-2">Error Loading Product</h2>
        <p className="text-muted-foreground mb-6">The product could not be found or you don't have permission to view it.</p>
        <Button onClick={() => setLocation("/dashboard")}>Return to Dashboard</Button>
      </div>
    );
  }

  if (isLoading || !product) {
    return (
      <div className="space-y-6">
        <div className="flex gap-4">
          <Skeleton className="h-10 w-24" />
          <Skeleton className="h-10 w-64" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Skeleton className="aspect-square w-full rounded-xl" />
          <div className="space-y-4">
            <Skeleton className="h-[200px] w-full" />
            <Skeleton className="h-[300px] w-full" />
          </div>
        </div>
      </div>
    );
  }

  const confidenceColor = 
    product.confidenceScore >= 80 ? "bg-green-500" :
    product.confidenceScore >= 50 ? "bg-yellow-500" : "bg-red-500";

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    updateMutation.mutate({ id, data: values }, {
      onSuccess: (updatedProduct) => {
        setIsEditing(false);
        queryClient.setQueryData(getGetProductQueryKey(id), updatedProduct);
        // Invalidate lists
        queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
        
        toast({
          title: "Product updated",
          description: "Your changes have been saved successfully.",
        });
      },
      onError: (error) => {
        toast({
          title: "Failed to update",
          description: error.message,
          variant: "destructive",
        });
      }
    });
  };

  const handleDelete = () => {
    deleteMutation.mutate({ id }, {
      onSuccess: () => {
        toast({
          title: "Product deleted",
          description: "The product has been removed from your catalog.",
        });
        queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
        setLocation("/products");
      },
      onError: (error) => {
        toast({
          title: "Failed to delete",
          description: error.message,
          variant: "destructive",
        });
      }
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={() => window.history.back()} data-testid="button-back">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-2xl font-bold tracking-tight line-clamp-1">{product.productName}</h1>
        </div>
        
        {!isEditing && (
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => setIsEditing(true)} data-testid="button-edit-product">
              <Edit2 className="mr-2 h-4 w-4" />
              Edit Details
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="icon" data-testid="button-delete-trigger">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete this product?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This action cannot be undone. This will permanently delete the product record and remove its data from our servers.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90" data-testid="button-delete-confirm">
                    {deleteMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Delete"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        {/* Left Col: Image */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="overflow-hidden border-border/50">
            <div className="aspect-square bg-muted flex items-center justify-center relative group">
              {product.imageUrl ? (
                <img 
                  src={product.imageUrl} 
                  alt={product.productName} 
                  className="w-full h-full object-contain"
                />
              ) : (
                <span className="text-muted-foreground">No image available</span>
              )}
            </div>
            <CardContent className="p-4 bg-muted/20 border-t flex items-center justify-between">
              <div className="flex items-center text-sm text-muted-foreground">
                <Info className="mr-2 h-4 w-4" />
                Added {format(new Date(product.createdAt), "MMM d, yyyy")}
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                AI Analysis
              </CardTitle>
              <CardDescription>Confidence metrics for generated data</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between items-center text-sm">
                  <span className="font-medium">Overall Confidence</span>
                  <span className="font-bold">{product.confidenceScore}%</span>
                </div>
                <Progress value={product.confidenceScore} indicatorClassName={confidenceColor} className="h-2" />
                <p className="text-xs text-muted-foreground mt-2 pt-2 border-t">
                  {product.confidenceScore >= 80 
                    ? "High confidence. Data is likely very accurate." 
                    : product.confidenceScore >= 50 
                    ? "Medium confidence. Please review the details carefully."
                    : "Low confidence. Manual correction strongly advised."}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Col: Details / Edit Form */}
        <div className="lg:col-span-3">
          {isEditing ? (
            <Card className="border-primary/20 shadow-md">
              <CardHeader>
                <CardTitle>Edit Product Details</CardTitle>
                <CardDescription>Make manual adjustments to the AI-generated content.</CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <FormField
                      control={form.control}
                      name="productName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Product Name</FormLabel>
                          <FormControl>
                            <Input {...field} data-testid="input-edit-name" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="category"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Category</FormLabel>
                          <FormControl>
                            <Input {...field} data-testid="input-edit-category" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Description</FormLabel>
                          <FormControl>
                            <Textarea 
                              {...field} 
                              className="min-h-[200px] resize-y" 
                              data-testid="input-edit-description"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="flex items-center gap-4 pt-4 border-t">
                      <Button 
                        type="submit" 
                        disabled={updateMutation.isPending}
                        data-testid="button-save-product"
                      >
                        {updateMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                        Save Changes
                      </Button>
                      <Button 
                        type="button" 
                        variant="ghost" 
                        onClick={() => {
                          setIsEditing(false);
                          form.reset();
                        }}
                        disabled={updateMutation.isPending}
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                </Form>
              </CardContent>
            </Card>
          ) : (
            <Card className="h-full">
              <CardContent className="p-8 space-y-8">
                <div>
                  <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">Product Name</h2>
                  <p className="text-xl md:text-2xl font-bold text-foreground">{product.productName}</p>
                </div>
                
                <div>
                  <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">Category</h2>
                  <Badge variant="secondary" className="text-sm px-3 py-1">
                    {product.category}
                  </Badge>
                </div>
                
                <div>
                  <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">Description</h2>
                  <div className="prose prose-slate dark:prose-invert max-w-none">
                    <p className="whitespace-pre-wrap text-foreground/90 leading-relaxed">
                      {product.description}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}