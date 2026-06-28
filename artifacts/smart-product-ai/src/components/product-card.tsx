import { Link } from "wouter";
import { format } from "date-fns";
import { Product } from "@workspace/api-client-react";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const confidenceColor = 
    product.confidenceScore >= 80 ? "bg-green-500" :
    product.confidenceScore >= 50 ? "bg-yellow-500" : "bg-red-500";

  return (
    <Link href={`/products/${product.id}`}>
      <Card className="overflow-hidden hover-elevate cursor-pointer transition-all border-border/50 group h-full flex flex-col" data-testid={`card-product-${product.id}`}>
        <div className="aspect-[4/3] w-full overflow-hidden bg-muted/30 relative">
          {product.imageUrl ? (
            <img 
              src={product.imageUrl} 
              alt={product.productName} 
              className="w-full h-full object-cover transition-transform group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground text-sm">
              No image
            </div>
          )}
          <Badge className="absolute top-2 right-2 shadow-sm" variant="secondary">
            {product.category || "Uncategorized"}
          </Badge>
        </div>
        <CardContent className="p-4 flex-1">
          <h3 className="font-semibold text-lg line-clamp-1 mb-1" title={product.productName}>
            {product.productName || "Unnamed Product"}
          </h3>
          <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
            {product.description || "No description generated."}
          </p>
          
          <div className="space-y-1.5 mt-auto">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground font-medium">AI Confidence</span>
              <span className="font-semibold">{product.confidenceScore}%</span>
            </div>
            <Progress value={product.confidenceScore} className="h-1.5" indicatorClassName={confidenceColor} />
          </div>
        </CardContent>
        <CardFooter className="p-4 pt-0 text-xs text-muted-foreground border-t border-border/50 mt-auto bg-muted/10 flex items-center justify-between">
          <span>Added</span>
          <span>{format(new Date(product.createdAt), "MMM d, yyyy")}</span>
        </CardFooter>
      </Card>
    </Link>
  );
}