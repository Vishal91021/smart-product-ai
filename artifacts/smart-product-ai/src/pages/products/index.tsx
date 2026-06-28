import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Search, Filter, Plus, Package } from "lucide-react";
import { useListProducts, useListCategories } from "@workspace/api-client-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductCard } from "@/components/product-card";

export default function ProductsList() {
  const [, setLocation] = useLocation();
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const { data: products, isLoading: productsLoading } = useListProducts({
    search: searchTerm || undefined,
    category: categoryFilter !== "all" ? categoryFilter : undefined,
  });

  const { data: categories } = useListCategories();

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">All Products</h1>
          <p className="text-muted-foreground mt-1">Manage your complete AI-analyzed catalog.</p>
        </div>
        <Button onClick={() => setLocation("/upload")} data-testid="button-new-upload">
          <Plus className="mr-2 h-4 w-4" />
          Analyze New Product
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-4 bg-muted/40 p-4 rounded-lg border">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search products by name or description..."
            className="pl-9 h-10 bg-background"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            data-testid="input-search-products"
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-full sm:w-[200px] h-10 bg-background" data-testid="select-category-filter">
            <Filter className="mr-2 h-4 w-4 text-muted-foreground" />
            <SelectValue placeholder="Filter Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories?.map((cat) => (
              <SelectItem key={cat} value={cat}>{cat}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {productsLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="flex flex-col space-y-3">
              <Skeleton className="h-[200px] w-full rounded-xl" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ))}
        </div>
      ) : products && products.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center p-16 text-center border rounded-xl border-dashed bg-muted/10">
          <Package className="h-16 w-16 text-muted-foreground mb-4 opacity-20" />
          <h3 className="text-xl font-medium text-foreground mb-2">No products found</h3>
          <p className="text-muted-foreground max-w-sm mx-auto mb-6">
            {searchTerm || categoryFilter !== "all" 
              ? "No products match your search criteria. Try adjusting your filters." 
              : "Your catalog is empty. Upload your first product image to get started."}
          </p>
          {(searchTerm || categoryFilter !== "all") ? (
            <Button variant="outline" onClick={() => { setSearchTerm(""); setCategoryFilter("all"); }}>
              Clear Filters
            </Button>
          ) : (
            <Button onClick={() => setLocation("/upload")}>
              Upload First Product
            </Button>
          )}
        </div>
      )}
    </div>
  );
}