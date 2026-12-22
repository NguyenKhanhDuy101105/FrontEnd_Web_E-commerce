import axios from "axios";

export interface GeoLocationResult {
  lat: number;
  lng: number;
  source?: "LOCAL_API" | "PHOTON" | "NOMINATIM" | "GPS" | "FALLBACK";
  formattedAddress?: string;
}

function normalizeVietnameseAdminName(text: string): string {
  if (!text) return "";
  return text
    .replace(
      /^(Thành phố|TP\.?|Tỉnh|Quận|Q\.?|Huyện|H\.?|Thị xã|TX\.?|Phường|P\.?|Xã|X\.?|Thị trấn|TT\.?)\s+/i,
      "",
    )
    .trim();
}

function stripStreetNumber(line: string): string {
  if (!line) return "";
  return line
    .replace(/^(Số|Số nhà|Ngõ|Ngách|Hẻm)\s*[\d\w/-]+[,\s]*/i, "")
    .replace(/^[\d\w/-]+\s+(?=[A-Za-zÀ-ỹ])/u, "")
    .trim();
}

export const getCoordinatesFromAddress = async (
  line: string,
  ward: string,
  district: string,
  city: string,
): Promise<GeoLocationResult> => {
  const cleanLine = (line || "").trim();
  const streetOnly = stripStreetNumber(cleanLine);
  const cleanWard = normalizeVietnameseAdminName(ward);
  const cleanDistrict = normalizeVietnameseAdminName(district);
  const cleanCity = normalizeVietnameseAdminName(city);

  const queryCandidates = Array.from(
    new Set(
      [
        [cleanLine, cleanWard, cleanDistrict, cleanCity, "Vietnam"]
          .filter(Boolean)
          .join(", "),
        [streetOnly, cleanWard, cleanDistrict, cleanCity, "Vietnam"]
          .filter(Boolean)
          .join(", "),
        [streetOnly, cleanDistrict, cleanCity, "Vietnam"]
          .filter(Boolean)
          .join(", "),
        [cleanWard, cleanDistrict, cleanCity, "Vietnam"]
          .filter(Boolean)
          .join(", "),
        [cleanDistrict, cleanCity, "Vietnam"].filter(Boolean).join(", "),
        [cleanCity, "Vietnam"].filter(Boolean).join(", "),
      ].filter((q) => q !== "Vietnam"),
    ),
  );

  const tryLocalApi = async (
    query: string,
  ): Promise<GeoLocationResult | null> => {
    try {
      const res = await axios.get("/api/geocoding", {
        params: { q: query },
        timeout: 4000,
      });
      const list = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.data)
          ? res.data.data
          : [];

      if (list.length > 0 && list[0].lat && (list[0].lon || list[0].lng)) {
        return {
          lat: parseFloat(list[0].lat),
          lng: parseFloat(list[0].lon ?? list[0].lng),
          source: "LOCAL_API",
        };
      }
    } catch {
      // Bỏ qua để thử nguồn tiếp theo
    }
    return null;
  };

  const tryPhotonApi = async (
    query: string,
  ): Promise<GeoLocationResult | null> => {
    try {
      const res = await axios.get("https://photon.komoot.io/api/", {
        params: {
          q: query,
          limit: 1,
          lat: 21.0285,
          lon: 105.8542,
        },
        timeout: 5000,
      });
      const feature = res.data?.features?.[0];
      const coords = feature?.geometry?.coordinates;
      if (Array.isArray(coords) && coords.length >= 2) {
        return {
          lng: Number(coords[0]),
          lat: Number(coords[1]),
          source: "PHOTON",
        };
      }
    } catch {
      // Bỏ qua để thử nguồn tiếp theo
    }
    return null;
  };

  for (const query of queryCandidates) {
    const localResult = await tryLocalApi(query);
    if (localResult) return localResult;

    const photonResult = await tryPhotonApi(query);
    if (photonResult) return photonResult;
  }

  return { lat: 21.0537, lng: 105.7351, source: "FALLBACK" };
};

export const getCurrentBrowserLocation = (): Promise<GeoLocationResult> => {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !navigator.geolocation) {
      reject(new Error("Trình duyệt không hỗ trợ định vị GPS."));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;

        try {
          const res = await axios.get(
            "https://nominatim.openstreetmap.org/reverse",
            {
              params: {
                format: "jsonv2",
                lat,
                lon: lng,
                "accept-language": "vi",
              },
              timeout: 5000,
            },
          );
          resolve({
            lat,
            lng,
            source: "GPS",
            formattedAddress: res.data?.display_name || "",
          });
        } catch {
          resolve({ lat, lng, source: "GPS" });
        }
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(
            new Error(
              "Bạn đã từ chối quyền truy cập vị trí. Vui lòng bật quyền Vị trí trên trình duyệt!",
            ),
          );
        } else {
          reject(new Error("Không thể xác định vị trí GPS hiện tại."));
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      },
    );
  });
};
