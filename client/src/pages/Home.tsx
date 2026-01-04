import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { MapPin, Plus, LogIn, LogOut, Loader2, Flame } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { getLoginUrl } from "@/const";
import { toast } from "sonner";
import { MapView } from "@/components/Map";
import { HeatmapManager } from "@/lib/heatmapManager";

type PropertyWithImages = {
  id: number;
  userId: number;
  address: string;
  description: string | null;
  category: "vacant" | "abandoned" | "deteriorated" | "other";
  latitude: string;
  longitude: string;
  createdAt: Date;
  updatedAt: Date;
  images: Array<{
    id: number;
    propertyId: number;
    imageUrl: string;
    fileKey: string;
    createdAt: Date;
  }>;
};

export default function Home() {
  const { user, loading: authLoading, isAuthenticated, logout } = useAuth();
  const [selectedProperty, setSelectedProperty] = useState<PropertyWithImages | null>(null);
  const [mapInstance, setMapInstance] = useState<google.maps.Map | null>(null);
  const [markers, setMarkers] = useState<google.maps.Marker[]>([]);
  const [searchAddress, setSearchAddress] = useState("");
  const [isPosting, setIsPosting] = useState(false);
  const [showHeatmap, setShowHeatmap] = useState(false);
  const heatmapManagerRef = useRef<HeatmapManager | null>(null);
  const [formData, setFormData] = useState({
    address: "",
    description: "",
    category: "vacant" as const,
    images: [] as string[],
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 物件一覧を取得
  const { data: properties = [], isLoading: propertiesLoading, refetch: refetchProperties } = trpc.properties.list.useQuery();

  // 物件投稿ミューテーション
  const createPropertyMutation = trpc.properties.create.useMutation({
    onSuccess: () => {
      toast.success("物件を投稿しました");
      setFormData({ address: "", description: "", category: "vacant", images: [] });
      refetchProperties();
    },
    onError: (error) => {
      toast.error(error.message || "投稿に失敗しました");
    },
  });

  // 住所検索ミューテーション
  const geocodeMutation = trpc.geocoding.geocodeAddress.useMutation({
    onSuccess: (data) => {
      if (mapInstance) {
        const location = { lat: data.latitude, lng: data.longitude };
        mapInstance.setCenter(location);
        mapInstance.setZoom(15);
        setFormData((prev) => ({
          ...prev,
          address: data.formattedAddress,
        }));
        toast.success("住所を検索しました");
      }
    },
    onError: () => {
      toast.error("住所が見つかりません");
    },
  });

  // マーカーを表示
  useEffect(() => {
    if (!mapInstance || !properties.length) return;

    // 既存のマーカーをクリア
    markers.forEach((marker) => marker.setMap(null));
    const newMarkers: google.maps.Marker[] = [];

    properties.forEach((property) => {
      const marker = new google.maps.Marker({
        position: {
          lat: parseFloat(property.latitude),
          lng: parseFloat(property.longitude),
        },
        map: showHeatmap ? null : mapInstance,
        title: property.address,
        icon: getCategoryIcon(property.category),
      });

      marker.addListener("click", () => {
        setSelectedProperty(property);
      });

      newMarkers.push(marker);
    });

    setMarkers(newMarkers);
  }, [mapInstance, properties, showHeatmap]);

  // ヒートマップを表示・非表示
  useEffect(() => {
    if (!mapInstance || !properties.length) return;

    if (!heatmapManagerRef.current) {
      heatmapManagerRef.current = new HeatmapManager(mapInstance);
    }

    if (showHeatmap) {
      // ヒートマップ用のポイントを作成
      const heatmapPoints = properties.map(
        (prop) =>
          new google.maps.LatLng(
            parseFloat(prop.latitude),
            parseFloat(prop.longitude)
          )
      );
      heatmapManagerRef.current.showHeatmap(heatmapPoints);
      // マーカーを非表示
      markers.forEach((marker) => marker.setMap(null));
    } else {
      heatmapManagerRef.current.hideHeatmap();
      // マーカーを表示
      markers.forEach((marker) => marker.setMap(mapInstance));
    }
  }, [showHeatmap, mapInstance, properties, markers]);

  // カテゴリーに応じたアイコンを取得
  const getCategoryIcon = (category: string) => {
    const colors: Record<string, string> = {
      vacant: "http://maps.google.com/mapfiles/ms/icons/yellow-dot.png",
      abandoned: "http://maps.google.com/mapfiles/ms/icons/red-dot.png",
      deteriorated: "http://maps.google.com/mapfiles/ms/icons/orange-dot.png",
      other: "http://maps.google.com/mapfiles/ms/icons/blue-dot.png",
    };
    return colors[category] || colors.other;
  };

  // 画像をBase64に変換
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        setFormData((prev) => ({
          ...prev,
          images: [...prev.images, base64],
        }));
      };
      reader.readAsDataURL(file);
    });
  };

  // 物件を投稿
  const handlePostProperty = async () => {
    if (!formData.address || !isAuthenticated) {
      toast.error("住所を入力してください");
      return;
    }

    setIsPosting(true);
    try {
      // 住所から座標を取得
      const geocodeResult = await geocodeMutation.mutateAsync({ address: formData.address });

      // 物件を投稿
      await createPropertyMutation.mutateAsync({
        address: geocodeResult.formattedAddress,
        description: formData.description,
        category: formData.category,
        latitude: geocodeResult.latitude,
        longitude: geocodeResult.longitude,
        images: formData.images,
      });
    } catch (error) {
      console.error("Error posting property:", error);
    } finally {
      setIsPosting(false);
    }
  };

  // 検索ボタンをクリック
  const handleSearch = async () => {
    if (!searchAddress) {
      toast.error("住所を入力してください");
      return;
    }
    await geocodeMutation.mutateAsync({ address: searchAddress });
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-background">
      {/* ヘッダー */}
      <header className="bg-card border-b border-border p-4 shadow-sm">
        <div className="container flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MapPin className="w-6 h-6 text-accent" />
            <h1 className="text-2xl font-bold text-foreground">空き家マップ</h1>
          </div>
          <div className="flex items-center gap-4">
            {isAuthenticated ? (
              <>
                <span className="text-sm text-muted-foreground">{user?.name}</span>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="default" size="sm" className="gap-2">
                      <Plus className="w-4 h-4" />
                      投稿
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-md">
                    <DialogHeader>
                      <DialogTitle>空き家を投稿</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="address">住所</Label>
                        <Input
                          id="address"
                          placeholder="例：東京都渋谷区"
                          value={formData.address}
                          onChange={(e) => setFormData((prev) => ({ ...prev, address: e.target.value }))}
                          className="form-input"
                        />
                      </div>
                      <div>
                        <Label htmlFor="category">カテゴリー</Label>
                        <Select value={formData.category} onValueChange={(value) => setFormData((prev) => ({ ...prev, category: value as any }))}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="vacant">空き家</SelectItem>
                            <SelectItem value="abandoned">廃墟</SelectItem>
                            <SelectItem value="deteriorated">老朽化</SelectItem>
                            <SelectItem value="other">その他</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="description">説明</Label>
                        <Textarea
                          id="description"
                          placeholder="物件の説明を入力"
                          value={formData.description}
                          onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                          className="form-input"
                          rows={4}
                        />
                      </div>
                      <div>
                        <Label htmlFor="images">画像</Label>
                        <Input
                          ref={fileInputRef}
                          id="images"
                          type="file"
                          multiple
                          accept="image/*"
                          onChange={handleImageUpload}
                          className="form-input"
                        />
                        {formData.images.length > 0 && (
                          <p className="text-sm text-muted-foreground mt-2">{formData.images.length}個の画像を選択</p>
                        )}
                      </div>
                      <Button
                        onClick={handlePostProperty}
                        disabled={isPosting || !formData.address}
                        className="w-full"
                      >
                        {isPosting ? <Loader2 className="animate-spin mr-2" /> : null}
                        投稿
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
                <Button variant="outline" size="sm" onClick={() => logout()} className="gap-2">
                  <LogOut className="w-4 h-4" />
                  ログアウト
                </Button>
              </>
            ) : (
              <Button asChild size="sm" className="gap-2">
                <a href={getLoginUrl()}>
                  <LogIn className="w-4 h-4" />
                  ログイン
                </a>
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* メインコンテンツ */}
      <div className="flex flex-1 gap-4 p-4 overflow-hidden">
        {/* 地図 */}
        <div className="flex-1 flex flex-col gap-4">
          {/* 検索バーとヒートマップトグル */}
          <div className="flex gap-2">
            <Input
              placeholder="住所を検索"
              value={searchAddress}
              onChange={(e) => setSearchAddress(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && handleSearch()}
              className="form-input"
            />
            <Button onClick={handleSearch} disabled={geocodeMutation.isPending} className="gap-2">
              {geocodeMutation.isPending ? <Loader2 className="animate-spin" /> : null}
              検索
            </Button>
            <Button
              onClick={() => setShowHeatmap(!showHeatmap)}
              variant={showHeatmap ? "default" : "outline"}
              className="gap-2"
              title="ヒートマップを表示・非表示"
            >
              <Flame className="w-4 h-4" />
              {showHeatmap ? "マーカー" : "ヒート"}
            </Button>
          </div>

          {/* 地図コンポーネント */}
          <MapView
            className="flex-1 rounded-lg shadow-lg h-full"
            onMapReady={(map: google.maps.Map) => {
              setMapInstance(map);
              // 日本の中心に設定
              map.setCenter({ lat: 36.2048, lng: 138.2529 });
              map.setZoom(5);
            }}
          />
        </div>

        {/* サイドバー */}
        <div className="w-80 flex flex-col gap-4">
          {/* 物件詳細 */}
          {selectedProperty && (
            <Card className="p-4 flex-1 overflow-y-auto">
              <h2 className="text-lg font-bold mb-4">{selectedProperty.address}</h2>
              <div className="space-y-3">
                <div>
                  <p className="text-sm text-muted-foreground">カテゴリー</p>
                  <p className="font-medium">{getCategoryLabel(selectedProperty.category)}</p>
                </div>
                {selectedProperty.description && (
                  <div>
                    <p className="text-sm text-muted-foreground">説明</p>
                    <p className="text-sm">{selectedProperty.description}</p>
                  </div>
                )}
                {selectedProperty.images.length > 0 && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">画像</p>
                    <div className="grid grid-cols-2 gap-2">
                      {selectedProperty.images.map((img) => (
                        <img
                          key={img.id}
                          src={img.imageUrl}
                          alt="物件画像"
                          className="w-full h-24 object-cover rounded"
                        />
                      ))}
                    </div>
                  </div>
                )}
                <p className="text-xs text-muted-foreground">
                  投稿日：{new Date(selectedProperty.createdAt).toLocaleDateString("ja-JP")}
                </p>
              </div>
            </Card>
          )}

          {/* 新着物件リスト */}
          <Card className="p-4 flex-1 overflow-y-auto">
            <h3 className="font-bold mb-4">新着物件</h3>
            {propertiesLoading ? (
              <div className="flex justify-center">
                <Loader2 className="animate-spin" />
              </div>
            ) : properties.length === 0 ? (
              <p className="text-sm text-muted-foreground">物件がまだ投稿されていません</p>
            ) : (
              <div className="space-y-2">
                {properties.slice(0, 10).map((property) => (
                  <div
                    key={property.id}
                    onClick={() => {
                      setSelectedProperty(property);
                      if (mapInstance) {
                        mapInstance.setCenter({
                          lat: parseFloat(property.latitude),
                          lng: parseFloat(property.longitude),
                        });
                        mapInstance.setZoom(15);
                      }
                    }}
                    className="p-2 bg-muted rounded cursor-pointer hover:bg-accent hover:text-accent-foreground transition-colors"
                  >
                    <p className="text-sm font-medium truncate">{property.address}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(property.createdAt).toLocaleDateString("ja-JP")}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

function getCategoryLabel(category: string) {
  const labels: Record<string, string> = {
    vacant: "空き家",
    abandoned: "廃墟",
    deteriorated: "老朽化",
    other: "その他",
  };
  return labels[category] || category;
}
