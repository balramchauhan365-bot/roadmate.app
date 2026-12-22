// Route map: OpenStreetMap tiles, city search by Nominatim, road line by OSRM (no API key).
import React from "react";
import { View } from "react-native";
import { WebView } from "react-native-webview";

const html = (cities) => `<!DOCTYPE html><html><head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>html,body,#m{height:100%;margin:0}#i{position:absolute;z-index:999;top:8px;left:50px;right:8px;background:#fff;border-radius:8px;padding:8px;font:700 13px sans-serif;color:#0B3D5C}</style>
</head><body><div id="m"></div><div id="i">Truck ka route yahan dikhega</div><script>
const cities=${JSON.stringify(cities).replace(/</g, "\\u003c")};
const info=(t)=>{document.getElementById("i").textContent=t};
const map=L.map("m").setView([26.9,75.8],6);
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{attribution:"© OpenStreetMap contributors"}).addTo(map);
(async()=>{ if(cities.length<2)return; info("Route load ho raha hai...");
 try{ const pts=[];
  for(const c of cities){
   const j=await (await fetch("https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&q="+encodeURIComponent(c))).json();
   if(!j[0]) return info("Map par shehar nahi mila: "+c);
   const p=[+j[0].lat,+j[0].lon]; pts.push(p);
   const label=document.createElement("b"); label.textContent=c;
   L.circleMarker(p,{radius:8,color:"#0B3D5C",fillColor:"#F2A900",fillOpacity:1}).addTo(map).bindTooltip(label,{permanent:true});
   await new Promise(r=>setTimeout(r,1100));
  }
  map.fitBounds(pts,{padding:[30,30]});
  const d=await (await fetch("https://router.project-osrm.org/route/v1/driving/"+pts.map(p=>p[1]+","+p[0]).join(";")+"?overview=full&geometries=geojson")).json();
  const r=d.routes[0];
  map.fitBounds(L.geoJSON(r.geometry,{style:{color:"#0B3D5C",weight:5}}).addTo(map).getBounds(),{padding:[30,30]});
  info(cities.join(" → ")+" · "+Math.round(r.distance/1000)+" km");
 }catch(e){ info("Map load nahi hua. Internet check karein.") }
})();
</script></body></html>`;

export default function RouteMap({ cities }) {
  return (
    <View style={{ height: 260 }}>
      <WebView originWhitelist={["*"]} source={{ html: html(cities), baseUrl: "https://roadmate-backend-g1aa.onrender.com" }} />
    </View>
  );
}
