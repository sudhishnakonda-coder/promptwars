import { useEffect, useState } from "react";
import { ImageOff, ShieldAlert } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

export default function ItemImage({
  itemId,
  hasImage,
  category,
  ownerId,
  alt = "Item photo",
  className = "w-full h-44 object-cover rounded-lg",
}) {
  const { user } = useAuth();
  const [blobUrl, setBlobUrl] = useState(null);
  const [imgError, setImgError] = useState(false);

  const isSensitiveId = category === "ID Cards";
  const isOwner = user && ownerId && user.id === ownerId;

  useEffect(() => {
    let active = true;
    let createdUrl = null;

    if (!hasImage || !isSensitiveId || !isOwner) {
      return undefined;
    }

    api
      .get(`/items/${itemId}/image`, { responseType: "blob" })
      .then((res) => {
        if (!active) return;
        createdUrl = URL.createObjectURL(res.data);
        setBlobUrl(createdUrl);
      })
      .catch(() => {
        if (active) setImgError(true);
      });

    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [itemId, hasImage, isSensitiveId, isOwner]);

  if (!hasImage || imgError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-slate-100 text-slate-400 rounded-lg ${className}`}
      >
        <ImageOff className="w-7 h-7 mb-1" />
        <span className="text-xs">No image</span>
      </div>
    );
  }

  if (isSensitiveId) {
    if (!isOwner) {
      return (
        <div
          className={`flex flex-col items-center justify-center bg-amber-50 border border-amber-200 text-amber-800 rounded-lg p-3 text-center ${className}`}
        >
          <ShieldAlert className="w-7 h-7 mb-1 text-amber-600" />
          <span className="text-xs font-medium">Protected ID Photo</span>
          <span className="text-[11px] text-amber-700">Hidden for privacy</span>
        </div>
      );
    }

    if (!blobUrl) {
      return <div className={`bg-slate-100 animate-pulse rounded-lg ${className}`} />;
    }

    return <img src={blobUrl} alt={alt} className={className} />;
  }

  return (
    <img
      src={`/api/items/${itemId}/image`}
      alt={alt}
      className={className}
      onError={() => setImgError(true)}
    />
  );
}

