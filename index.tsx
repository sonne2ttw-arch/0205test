import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { Bell, Plus, Trash2, Search, Link as LinkIcon, AlertCircle, ShoppingCart, ExternalLink, Play, Square, Loader2 } from "lucide-react";
import { GoogleGenAI, Type } from "@google/genai";

// Initialize Gemini API
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Types
interface ProductItem {
  id: string;
  title: string;
  price: number;
  condition: string;
  keyword: string;
  timestamp: Date;
  imageUrl?: string;
}

const App = () => {
  // State
  const [keywords, setKeywords] = useState<string[]>(["高达", "Nintendo Switch"]);
  const [urls, setUrls] = useState<string[]>([]);
  const [newKeyword, setNewKeyword] = useState("");
  const [newUrl, setNewUrl] = useState("");
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [logs, setLogs] = useState<ProductItem[]>([]);
  const [activeTab, setActiveTab] = useState<"keywords" | "links">("keywords");
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>("default");
  const [isProcessing, setIsProcessing] = useState(false);

  // Refs for interval management
  const intervalRef = useRef<number | null>(null);

  // Check notification permission on mount
  useEffect(() => {
    if ("Notification" in window) {
      setNotificationPermission(Notification.permission);
    }
  }, []);

  // Request Notification Permission
  const requestNotificationPermission = async () => {
    if (!("Notification" in window)) {
      alert("This browser does not support desktop notifications");
      return;
    }
    const permission = await Notification.requestPermission();
    setNotificationPermission(permission);
    if (permission === "granted") {
      new Notification("通知已开启", {
        body: "您将在监测到新商品时收到提醒。",
        icon: "https://www.suruga-ya.jp/favicon.ico" // Using generic icon or placeholder
      });
    }
  };

  // Add Keyword
  const addKeyword = () => {
    if (!newKeyword.trim()) return;
    if (keywords.length >= 20) {
      alert("最多只能添加20个关键词");
      return;
    }
    if (keywords.includes(newKeyword.trim())) return;
    setKeywords([...keywords, newKeyword.trim()]);
    setNewKeyword("");
  };

  // Remove Keyword
  const removeKeyword = (kw: string) => {
    setKeywords(keywords.filter((k) => k !== kw));
  };

  // Add URL
  const addUrl = () => {
    if (!newUrl.trim()) return;
    setUrls([...urls, newUrl.trim()]);
    setNewUrl("");
  };

  // Remove URL
  const removeUrl = (url: string) => {
    setUrls(urls.filter((u) => u !== url));
  };

  // Gemini: Generate Mock Product
  const fetchMockProduct = async (keyword: string): Promise<ProductItem | null> => {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Create a realistic, fictional product listing for the Japanese second-hand store 'Surugaya' based on the search keyword: "${keyword}".
        Return a JSON object with:
        - title: Specific Japanese product name (include some Japanese characters)
        - price: number (in Yen, between 500 and 50000)
        - condition: string (e.g., "中古 - 良い", "新品", "難あり")
        - description: short description
        `,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              price: { type: Type.NUMBER },
              condition: { type: Type.STRING },
              description: { type: Type.STRING }
            },
            required: ["title", "price", "condition"]
          }
        }
      });

      const data = JSON.parse(response.text || "{}");
      if (!data.title) return null;

      return {
        id: Math.random().toString(36).substr(2, 9),
        title: data.title,
        price: data.price,
        condition: data.condition,
        keyword: keyword,
        timestamp: new Date(),
      };
    } catch (error) {
      console.error("Error generating product:", error);
      return null;
    }
  };

  // Simulation Logic
  useEffect(() => {
    if (isMonitoring) {
      // Immediate check on start? Maybe wait for interval.
      intervalRef.current = setInterval(async () => {
        if (keywords.length === 0 && urls.length === 0) return;
        if (isProcessing) return;

        // 30% chance to find something to keep it realistic but not spammy
        if (Math.random() > 0.3) return;

        setIsProcessing(true);
        
        // Pick a random keyword to simulate a "hit"
        // (Ignoring URLs for simulation simplicity as we can't scrape, but we'll pretend)
        const targetList = keywords.length > 0 ? keywords : ["General Item"];
        const randomKeyword = targetList[Math.floor(Math.random() * targetList.length)];

        const product = await fetchMockProduct(randomKeyword);
        
        if (product) {
          setLogs((prev) => [product, ...prev]);
          
          // Trigger Notification
          if (Notification.permission === "granted") {
            new Notification(`新商品发现: ${product.keyword}`, {
              body: `${product.title}\n价格: ¥${product.price}`,
            });
          }
        }
        setIsProcessing(false);

      }, 8000); // Check every 8 seconds
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isMonitoring, keywords, urls, isProcessing]);

  // Handle Enter Key
  const handleKeyDown = (e: React.KeyboardEvent, action: () => void) => {
    if (e.key === 'Enter') action();
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between sticky top-0 z-10 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-lg text-white">
            <Search size={24} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900 tracking-tight">Surugaya Watcher</h1>
            <p className="text-xs text-gray-500">骏河屋上新监控助手</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium ${isMonitoring ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
            <span className={`w-2 h-2 rounded-full ${isMonitoring ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`}></span>
            {isMonitoring ? "监控运行中" : "已停止"}
          </div>
          {notificationPermission !== "granted" && (
            <button 
              onClick={requestNotificationPermission}
              className="text-sm text-blue-600 hover:text-blue-800 font-medium flex items-center gap-1"
            >
              <Bell size={16} /> 开启通知
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 md:grid-cols-12 gap-6">
        
        {/* Left Panel: Configuration */}
        <section className="md:col-span-4 lg:col-span-3 space-y-6">
          
          {/* Controls Card */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">控制台</h2>
            <button
              onClick={() => setIsMonitoring(!isMonitoring)}
              className={`w-full py-3 px-4 rounded-lg flex items-center justify-center gap-2 font-semibold transition-all shadow-sm ${
                isMonitoring 
                  ? "bg-red-50 text-red-600 border border-red-200 hover:bg-red-100" 
                  : "bg-blue-600 text-white hover:bg-blue-700 hover:shadow-md"
              }`}
            >
              {isMonitoring ? (
                <><Square size={18} fill="currentColor" /> 停止监控</>
              ) : (
                <><Play size={18} fill="currentColor" /> 开始监控</>
              )}
            </button>
            <div className="mt-3 text-xs text-center text-gray-400">
              {isMonitoring ? "正在后台轮询数据..." : "点击开始以启动监控进程"}
            </div>
          </div>

          {/* Configuration Card */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden flex flex-col h-[500px]">
            <div className="flex border-b border-gray-200">
              <button
                onClick={() => setActiveTab("keywords")}
                className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 ${
                  activeTab === "keywords" ? "bg-white text-blue-600 border-b-2 border-blue-600" : "bg-gray-50 text-gray-500 hover:text-gray-700"
                }`}
              >
                <Search size={16} /> 关键词 ({keywords.length}/20)
              </button>
              <button
                onClick={() => setActiveTab("links")}
                className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 ${
                  activeTab === "links" ? "bg-white text-blue-600 border-b-2 border-blue-600" : "bg-gray-50 text-gray-500 hover:text-gray-700"
                }`}
              >
                <LinkIcon size={16} /> 商品链接
              </button>
            </div>

            <div className="p-4 flex-1 flex flex-col min-h-0">
              {activeTab === "keywords" ? (
                <>
                  <div className="flex gap-2 mb-4">
                    <input
                      type="text"
                      value={newKeyword}
                      onChange={(e) => setNewKeyword(e.target.value)}
                      onKeyDown={(e) => handleKeyDown(e, addKeyword)}
                      placeholder="输入关键词..."
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      disabled={isMonitoring}
                    />
                    <button
                      onClick={addKeyword}
                      disabled={isMonitoring || !newKeyword.trim() || keywords.length >= 20}
                      className="bg-gray-900 text-white p-2 rounded-lg hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Plus size={20} />
                    </button>
                  </div>
                  <div className="overflow-y-auto flex-1 space-y-2 pr-1">
                    {keywords.length === 0 && (
                      <div className="text-center py-8 text-gray-400 text-sm">暂无关键词</div>
                    )}
                    {keywords.map((kw, idx) => (
                      <div key={idx} className="flex items-center justify-between bg-gray-50 px-3 py-2 rounded-lg border border-gray-100 group">
                        <span className="text-sm text-gray-700 truncate">{kw}</span>
                        {!isMonitoring && (
                          <button onClick={() => removeKeyword(kw)} className="text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <>
                   <div className="flex gap-2 mb-4">
                    <input
                      type="text"
                      value={newUrl}
                      onChange={(e) => setNewUrl(e.target.value)}
                      onKeyDown={(e) => handleKeyDown(e, addUrl)}
                      placeholder="输入骏河屋商品URL..."
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      disabled={isMonitoring}
                    />
                    <button
                      onClick={addUrl}
                      disabled={isMonitoring || !newUrl.trim()}
                      className="bg-gray-900 text-white p-2 rounded-lg hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Plus size={20} />
                    </button>
                  </div>
                   <div className="overflow-y-auto flex-1 space-y-2 pr-1">
                    {urls.length === 0 && (
                      <div className="text-center py-8 text-gray-400 text-sm">暂无监控链接</div>
                    )}
                    {urls.map((u, idx) => (
                      <div key={idx} className="flex items-center justify-between bg-gray-50 px-3 py-2 rounded-lg border border-gray-100 group">
                        <span className="text-sm text-gray-700 truncate w-4/5">{u}</span>
                         {!isMonitoring && (
                          <button onClick={() => removeUrl(u)} className="text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
            {isMonitoring && (
               <div className="bg-yellow-50 px-4 py-2 text-xs text-yellow-700 border-t border-yellow-100 flex items-center gap-2">
                 <AlertCircle size={12} /> 编辑功能在监控运行时锁定
               </div>
            )}
          </div>
        </section>

        {/* Right Panel: Feed */}
        <section className="md:col-span-8 lg:col-span-9 flex flex-col h-full min-h-[500px]">
           <div className="bg-white rounded-xl shadow-sm border border-gray-200 flex-1 flex flex-col overflow-hidden">
             <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
               <h2 className="font-semibold text-gray-900 flex items-center gap-2">
                 <Bell size={18} className="text-blue-600" />
                 上新动态
                 {logs.length > 0 && <span className="bg-blue-100 text-blue-700 text-xs px-2 py-0.5 rounded-full">{logs.length}</span>}
               </h2>
               <div className="flex items-center gap-2 text-xs text-gray-500">
                  {isProcessing && <span className="flex items-center gap-1 text-blue-600"><Loader2 size={12} className="animate-spin"/> 正在检查数据源...</span>}
               </div>
             </div>
             
             <div className="flex-1 overflow-y-auto bg-gray-50 p-4 space-y-4">
               {logs.length === 0 ? (
                 <div className="h-full flex flex-col items-center justify-center text-gray-400 space-y-4">
                   <div className="bg-gray-100 p-6 rounded-full">
                     <Search size={48} className="text-gray-300" />
                   </div>
                   <p>暂无新商品发现</p>
                   {isMonitoring && <p className="text-sm animate-pulse">正在持续监控中...</p>}
                 </div>
               ) : (
                 logs.map((item) => (
                   <div key={item.id} className="bg-white rounded-lg p-4 border border-gray-200 shadow-sm hover:shadow-md transition-shadow animate-in slide-in-from-top-2 duration-300">
                     <div className="flex flex-col sm:flex-row gap-4">
                       {/* Placeholder Image */}
                       <div className="w-full sm:w-24 h-24 bg-gray-100 rounded-md flex items-center justify-center shrink-0">
                         <ShoppingCart className="text-gray-300" size={32} />
                       </div>
                       
                       <div className="flex-1 min-w-0">
                         <div className="flex items-start justify-between">
                           <div>
                             <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-600 mb-1">
                               关键词匹配: {item.keyword}
                             </span>
                             <h3 className="font-bold text-gray-900 line-clamp-2 leading-tight mb-1">
                               {item.title}
                             </h3>
                           </div>
                           <span className="text-xs text-gray-400 whitespace-nowrap ml-2">
                             {item.timestamp.toLocaleTimeString()}
                           </span>
                         </div>
                         
                         <div className="flex items-center gap-3 mt-2">
                           <span className="text-lg font-bold text-orange-600">
                             ¥{item.price.toLocaleString()}
                           </span>
                           <span className="text-xs px-2 py-1 bg-gray-100 text-gray-600 rounded">
                             {item.condition}
                           </span>
                         </div>
                       </div>
                       
                       <div className="flex sm:flex-col justify-end gap-2 mt-2 sm:mt-0">
                         <button className="flex-1 sm:flex-none px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2">
                           立即购买 <ExternalLink size={14} />
                         </button>
                       </div>
                     </div>
                   </div>
                 ))
               )}
             </div>
           </div>
        </section>
      </main>
    </div>
  );
};

const root = createRoot(document.getElementById("root")!);
root.render(<App />);