'use strict';
/* Generated from project.json by tools/gen_properties.py — do not edit by hand */
const WE_PROPERTIES = {
 "schemecolor": {
  "order": 0,
  "text": "ui_browse_properties_scheme_color",
  "type": "color",
  "value": "0.06 0.13 0.2"
 },
 "hemisphere": {
  "order": 1,
  "text": "Hemisphere",
  "type": "combo",
  "value": "E",
  "options": [
   {
    "label": "East (Eurasia)",
    "value": "E"
   },
   {
    "label": "West (Americas)",
    "value": "W"
   }
  ]
 },
 "timescale": {
  "order": 2,
  "text": "Journey speed",
  "type": "combo",
  "value": "1",
  "options": [
   {
    "label": "Real time",
    "value": "1"
   },
   {
    "label": "5× faster",
    "value": "5"
   },
   {
    "label": "20× faster",
    "value": "20"
   },
   {
    "label": "60× faster",
    "value": "60"
   }
  ]
 },
 "maxaway": {
  "order": 3,
  "text": "Travels while closed",
  "type": "combo",
  "value": "8",
  "options": [
   {
    "label": "No",
    "value": "0"
   },
   {
    "label": "Up to 30 minutes",
    "value": "0.5"
   },
   {
    "label": "Up to 2 hours",
    "value": "2"
   },
   {
    "label": "Up to 8 hours",
    "value": "8"
   },
   {
    "label": "Up to 1 day",
    "value": "24"
   },
   {
    "label": "Up to 3 days",
    "value": "72"
   }
  ]
 },
 "zoom": {
  "order": 4,
  "text": "Zoom",
  "type": "slider",
  "value": 100,
  "min": 50,
  "max": 200,
  "step": 5,
  "fraction": false
 },
 "timemode": {
  "order": 5,
  "text": "Time of day",
  "type": "combo",
  "value": "local",
  "options": [
   {
    "label": "Where the train is",
    "value": "local"
   },
   {
    "label": "My own clock",
    "value": "pc"
   }
  ]
 },
 "weather": {
  "order": 6,
  "text": "Weather",
  "type": "combo",
  "value": "auto",
  "options": [
   {
    "label": "Local climate",
    "value": "auto"
   },
   {
    "label": "Clear",
    "value": "clear"
   },
   {
    "label": "Fair",
    "value": "fair"
   },
   {
    "label": "Cloudy",
    "value": "cloudy"
   },
   {
    "label": "Rain or snow",
    "value": "rain"
   },
   {
    "label": "Thunderstorm",
    "value": "storm"
   },
   {
    "label": "Fog",
    "value": "fog"
   }
  ]
 },
 "degrees": {
  "order": 7,
  "text": "Temperature in",
  "type": "combo",
  "value": "C",
  "options": [
   {
    "label": "°C",
    "value": "C"
   },
   {
    "label": "°F",
    "value": "F"
   }
  ]
 },
 "units": {
  "order": 8,
  "text": "Distances in",
  "type": "combo",
  "value": "km",
  "options": [
   {
    "label": "Kilometres",
    "value": "km"
   },
   {
    "label": "Miles",
    "value": "mi"
   }
  ]
 },
 "autonext": {
  "order": 9,
  "text": "Choose the next destination automatically",
  "type": "bool",
  "value": true
 },
 "quality": {
  "order": 10,
  "text": "Picture quality",
  "type": "combo",
  "value": "auto",
  "options": [
   {
    "label": "Automatic",
    "value": "auto"
   },
   {
    "label": "High",
    "value": "high"
   },
   {
    "label": "Low",
    "value": "low"
   }
  ]
 },
 "reaction": {
  "order": 11,
  "text": "The scene responds to your music",
  "type": "bool",
  "value": true
 },
 "nowplaying": {
  "order": 12,
  "text": "Show the song playing on boards and hoardings",
  "type": "bool",
  "value": true
 },
 "interface": {
  "order": 30,
  "text": "Interface",
  "type": "combo",
  "value": "always",
  "options": [
   {
    "label": "Always shown",
    "value": "always"
   },
   {
    "label": "Shown on a click",
    "value": "click"
   }
  ]
 },
 "uisize": {
  "order": 31,
  "text": "Interface size",
  "type": "combo",
  "value": "1",
  "options": [
   {
    "label": "Normal",
    "value": "1"
   },
   {
    "label": "Large",
    "value": "1.25"
   },
   {
    "label": "Larger",
    "value": "1.5"
   },
   {
    "label": "Largest",
    "value": "2"
   }
  ]
 },
 "mapview": {
  "order": 32,
  "text": "Mini map",
  "type": "combo",
  "value": "mini",
  "options": [
   {
    "label": "Shown",
    "value": "mini"
   },
   {
    "label": "Hidden",
    "value": "hidden"
   }
  ]
 },
 "linestrip": {
  "order": 33,
  "text": "Route strip",
  "type": "bool",
  "value": true
 },
 "postcards": {
  "order": 34,
  "text": "Postcard on arrival",
  "type": "bool",
  "value": true
 },
 "taskbar": {
  "order": 35,
  "text": "Taskbar space, px",
  "type": "slider",
  "value": 48,
  "min": 0,
  "max": 120
 },
 "savecode": {
  "order": 90,
  "text": "Load a save code (“Copy save code” in the log)",
  "type": "textinput",
  "value": ""
 }
};
