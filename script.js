const apiKey = "9a689f3f611a796d9ad931cedb21b053";

/* UI elements */
const cityElement = document.getElementById("city");
const tempElement = document.getElementById("temperature");
const conditionElement = document.getElementById("condition");
const rangeElement = document.getElementById("range");
const errorMsg = document.getElementById("errorMsg");
const bg = document.querySelector(".weather-bg");

const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");

const hourlyContainer = document.getElementById("hourlyContainer");
const weeklyContainer = document.getElementById("weeklyContainer");

const aqiValue = document.getElementById("aqiValue");
const uvValue = document.getElementById("uvValue");
const sunriseValue = document.getElementById("sunriseValue");
const windValue = document.getElementById("windValue");
const humidityValue = document.getElementById("humidityValue");
const rainValue = document.getElementById("rainValue");
const animationLayer = document.querySelector(".weather-animation");
const timeNow = document.getElementById("timeNow");


/* NEW extra fields */
let feelsLikeCard;
let pressureCard;
let visibilityCard;
let cloudsCard;

const hourTab = document.getElementById("hourTab");
const weekTab = document.getElementById("weekTab");

function showError(msg){ errorMsg.textContent = msg; }

/* ------- shimmer loading ------- */
function setSkeleton(on=true){
  const targets = [
    cityElement,tempElement,conditionElement,rangeElement
  ];
  targets.forEach(el=>{
    if(on){ el.classList.add("skeleton"); el.textContent=""; }
    else el.classList.remove("skeleton");
  });
}

/* ------- fetch flow ------- */
async function getWeather(city){
  try{
    showError("Loading...");
    setSkeleton(true);
    searchBtn.disabled = true;

    const res = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${apiKey}&units=metric`
    );
    const current = await res.json();

    if(current.cod!==200){
      showError(current.message);
      return;
    }

    const {lat,lon}=current.coord;
    localStorage.setItem("lastCity",city);

    populateCurrent(current);

    const forecastRes = await fetch(
      `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`
    );
    const forecast = await forecastRes.json();
    

    populateHourly(forecast.list);
    populateWeekly(forecast.list);

    const aqiRes = await fetch(
      `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${apiKey}`
    );
    const aqi = await aqiRes.json();

    populateDetails(current,forecast,aqi);

    showError("");
  }
  catch(e){
    showError("Network error");
  }
  finally{
    setSkeleton(false);
    searchBtn.disabled=false;
  }
}

/* ------- CURRENT WEATHER ------- */
function populateCurrent(data){

  const temp=Math.round(data.main.temp);
  const min=Math.round(data.main.temp_min);
  const max=Math.round(data.main.temp_max);

  const condition=data.weather[0].main;
  const icon=data.weather[0].icon;

  cityElement.textContent=data.name;
  tempElement.textContent=`${temp}°`;
  conditionElement.textContent=condition;
  rangeElement.textContent=`H:${max}° L:${min}°`;

  const now = new Date();
  timeNow.textContent = now.toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"});


  changeBackground(condition,icon);
}

/* ------- ANIMATED BACKGROUNDS ------- */
function changeBackground(condition, icon){

  const night = icon.includes("n");

  animationLayer.innerHTML = "";

  const themes = {
    clearDay: "linear-gradient(180deg,#4fb3ff,#0072ff)",
    clearNight: "linear-gradient(180deg,#020024,#220044)",
    clouds: "linear-gradient(180deg,#6c7a8d,#2b2f46)",
    rain: "linear-gradient(180deg,#1a2838,#1f3a73)",
    haze: "linear-gradient(180deg,#7f7f7f,#3f3f3f)",
    default: "linear-gradient(180deg,#3c2a78,#2a1d61)"
  };

  if(condition==="Clear" && !night) bg.style.background = themes.clearDay;
  else if(condition==="Clear" && night) bg.style.background = themes.clearNight;
  else if(condition==="Clouds") bg.style.background = themes.clouds;
  else if(condition==="Rain"||condition==="Drizzle") bg.style.background = themes.rain;
  else if(condition==="Haze"||condition==="Mist"||condition==="Fog"||condition==="Smoke") bg.style.background = themes.haze;
  else bg.style.background = themes.default;

  // SUN
  if(condition==="Clear" && !night){
    const sun=document.createElement("div");
    sun.className="sun";
    animationLayer.appendChild(sun);
  }

  // MOON
  if(night){
    const moon=document.createElement("div");
    moon.className="moon";
    animationLayer.appendChild(moon);
  }

  // CLOUD
  if(condition==="Clouds"){
    const cloud=document.createElement("div");
    cloud.className="cloud";
    animationLayer.appendChild(cloud);
  }

  // RAIN
  if(condition==="Rain"||condition==="Drizzle"){
    for(let i=0;i<40;i++){
      const drop=document.createElement("div");
      drop.className="rain-drop";
      drop.style.left=Math.random()*100+"%";
      drop.style.animationDuration=(0.5+Math.random())+"s";
      animationLayer.appendChild(drop);
    }
  }

  // FOG / MIST
  if(condition==="Mist"||condition==="Fog"||condition==="Haze"||condition==="Smoke"){
    for(let i=0;i<3;i++){
      const fog=document.createElement("div");
      fog.className="fog";
      fog.style.animationDelay=i*5+"s";
      animationLayer.appendChild(fog);
    }
  }
}


/* ------- HOURLY ------- */
function populateHourly(list){

  hourlyContainer.innerHTML="";

  list.slice(0,12).forEach((item,i)=>{
    const t=new Date(item.dt*1000);
    const hr=(t.getHours()%12||12)+(t.getHours()>=12?" PM":" AM");
    const temp=Math.round(item.main.temp);
    const icon=item.weather[0].icon;

    hourlyContainer.innerHTML+=`
      <div class="forecast-card">
        <p>${i===0?"Now":hr}</p>
        <img src="https://openweathermap.org/img/wn/${icon}.png">
        <h3>${temp}°</h3>
      </div>
    `;
  });
}

/* ------- WEEKLY ------- */
function populateWeekly(list){

  weeklyContainer.innerHTML="";

  const days={};

  list.forEach(item=>{
    const d=new Date(item.dt*1000).toLocaleDateString("en",{weekday:"short"});
    if(!days[d]) days[d]=[];
    days[d].push(item.main.temp);
  });

  Object.keys(days).slice(0,7).forEach(day=>{
    const min=Math.round(Math.min(...days[day]));
    const max=Math.round(Math.max(...days[day]));
    weeklyContainer.innerHTML+=`
      <div class="week-row">
        <span>${day}</span>
        <span>${max}° / ${min}°</span>
      </div>
    `;
  });
}

/* ------- DETAILS + EXTRA FIELDS ------- */
function populateDetails(current,forecast,aqi){

  const aqiLevel=["Good","Fair","Moderate","Poor","Very Poor"];
  aqiValue.textContent = aqiLevel[aqi.list[0].main.aqi-1];

  const sr=new Date(current.sys.sunrise*1000);
  sunriseValue.textContent =
    sr.getHours()+":"+sr.getMinutes().toString().padStart(2,"0");

  windValue.textContent=current.wind.speed+" km/h";
  humidityValue.textContent=current.main.humidity+"%";
  rainValue.textContent=(forecast.list[0].rain?.["3h"]||0).toFixed(1)+" mm";

  /* EXTRA CARDS */
  addExtraStats({
    feels:`${Math.round(current.main.feels_like)}°`,
    pressure:`${current.main.pressure} hPa`,
    visibility:`${(current.visibility/1000).toFixed(1)} km`,
    clouds:`${current.clouds.all}%`
  });
}

/* ------- add extra cards dynamically ------- */
function addExtraStats(data){

  if(!feelsLikeCard){
    const details=document.querySelector(".details");

    feelsLikeCard = document.createElement("div");
    feelsLikeCard.className="card";
    feelsLikeCard.innerHTML=`<p>Feels Like</p><h3 id="feelVal">—</h3>`;

    pressureCard = document.createElement("div");
    pressureCard.className="card";
    pressureCard.innerHTML=`<p>Pressure</p><h3 id="pressVal">—</h3>`;

    visibilityCard = document.createElement("div");
    visibilityCard.className="card";
    visibilityCard.innerHTML=`<p>Visibility</p><h3 id="visVal">—</h3>`;

    cloudsCard = document.createElement("div");
    cloudsCard.className="card";
    cloudsCard.innerHTML=`<p>Clouds</p><h3 id="cloudVal">—</h3>`;

    details.append(feelsLikeCard,pressureCard,visibilityCard,cloudsCard);
  }

  document.getElementById("feelVal").textContent=data.feels;
  document.getElementById("pressVal").textContent=data.pressure;
  document.getElementById("visVal").textContent=data.visibility;
  document.getElementById("cloudVal").textContent=data.clouds;
}

/* ------- tabs ------- */
hourTab.onclick=()=>{
  hourTab.classList.add("active");
  weekTab.classList.remove("active");
  hourlyContainer.style.display="flex";
  weeklyContainer.style.display="none";
};

weekTab.onclick=()=>{
  weekTab.classList.add("active");
  hourTab.classList.remove("active");
  hourlyContainer.style.display="none";
  weeklyContainer.style.display="block";
};

/* ------- search ------- */
searchBtn.onclick=()=>{ 
  const c=cityInput.value.trim();
  if(c) getWeather(c);
};
cityInput.addEventListener("keydown",e=>{
  if(e.key==="Enter") searchBtn.click();
});

/* ------- load last city ------- */
getWeather(localStorage.getItem("lastCity") || "Mumbai");
