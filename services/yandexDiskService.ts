
import { GoogleFile } from "../types";

export class YandexDiskService {
  private baseUrl = "https://cloud-api.yandex.net/v1/disk/public/resources";

  /**
   * Получает список аудиофайлов из публичной папки Яндекс Диска с прямыми ссылками
   * Возвращает объект { name: "Название папки", files: [...] }
   */
  public async listFiles(publicUrl: string): Promise<{ name: string; files: GoogleFile[] }> {
    try {
      // Очищаем ссылку от лишних пробелов
      const cleanUrl = publicUrl.trim();
      if (!cleanUrl) throw new Error("Ссылка пуста");

      console.log("Fetching Yandex Disk folder:", cleanUrl);

      // Запрашиваем содержимое папки. Яндекс возвращает поле 'file' для публичных файлов,
      // которое является прямой ссылкой на скачивание/прослушивание.
      const url = `${this.baseUrl}?public_key=${encodeURIComponent(cleanUrl)}&limit=500`;
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
        referrerPolicy: "no-referrer"
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error("Yandex API Error Response:", errorData);
        
        if (response.status === 404) throw new Error("Папка не найдена или доступ к ней закрыт.");
        if (response.status === 403) throw new Error("Доступ к ресурсу ограничен Яндексом.");
        throw new Error(errorData.message || "Ошибка при обращении к Яндекс Диску.");
      }

      const data = await response.json();
      
      // Если это файл, а не папка, Яндекс вернет объект файла напрямую без _embedded
      if (data.type === 'file') {
        const file = {
          id: data.resource_id || data.path,
          name: data.name,
          mimeType: data.mime_type || 'audio/mpeg',
          size: data.size?.toString() || "0",
          webContentLink: data.file
        };
        return {
          name: data.name || "Файл",
          files: [file]
        };
      }

      // Если папка
      const items = (data._embedded && data._embedded.items) ? data._embedded.items : [];

      // Фильтруем аудио и сразу сохраняем прямую ссылку в webContentLink
      const files = items
        .filter((item: any) => item.type === 'file' && (item.mime_type?.includes('audio') || item.name?.toLowerCase().endsWith('.mp3')))
        .map((item: any) => ({
          id: item.resource_id || item.path,
          name: item.name,
          mimeType: item.mime_type || 'audio/mpeg',
          size: item.size?.toString() || "0",
          webContentLink: item.file // Это прямая ссылка на файл!
        }));

      return {
        name: data.name || "Папка",
        files: files
      };

    } catch (e: any) {
      console.error("Yandex Disk Service Error:", e);
      throw e;
    }
  }

  /**
   * Запасной метод, если прямая ссылка не пришла в общем списке
   */
  public async getDownloadUrl(publicUrl: string, path: string): Promise<string> {
    try {
      const url = `${this.baseUrl}/download?public_key=${encodeURIComponent(publicUrl)}&path=${encodeURIComponent(path)}`;
      const response = await fetch(url, { 
        method: 'GET',
        referrerPolicy: "no-referrer",
        headers: {
          'Accept': 'application/json'
        }
      });
      
      if (!response.ok) throw new Error(`Yandex Download API error: ${response.status}`);
      
      const data = await response.json();
      if (!data.href) throw new Error("No download link (href) in Yandex response");
      
      return data.href;
    } catch (e: any) {
      console.error("getDownloadUrl error:", e.message);
      throw e;
    }
  }
}
