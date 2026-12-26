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
   },
   {
    "label": "240× faster",
    "value": "240"
   }
  ]
 },
 "maxaway": {
  "order": 3,
  "text": "Runs while closed, up to",
  "type": "combo",
  "value": "8",
  "options": [
   {
    "label": "Not at all",
    "value": "0"
   },
   {
    "label": "30 minutes",
    "value": "0.5"
   },
   {
    "label": "2 hours",
    "value": "2"
   },
   {
    "label": "8 hours",
    "value": "8"
   },
   {
    "label": "1 day",
    "value": "24"
   },
   {
    "label": "3 days",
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
 "reaction": {
  "order": 10,
  "text": "The scene answers to your music",
  "type": "bool",
  "value": true
 },
 "nowplaying": {
  "order": 11,
  "text": "Show the track on boards and hoardings",
  "type": "bool",
  "value": true
 },
 "mapview": {
  "order": 30,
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
  "order": 31,
  "text": "Line strip",
  "type": "bool",
  "value": true
 },
 "postcards": {
  "order": 32,
  "text": "Postcard on arrival",
  "type": "bool",
  "value": true
 },
 "taskbar": {
  "order": 33,
  "text": "Taskbar space, px",
  "type": "slider",
  "value": 48,
  "min": 0,
  "max": 120
 },
 "savecode": {
  "order": 90,
  "text": "Load a save code (the log's “Copy save code”)",
  "type": "textinput",
  "value": ""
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
    "label": "My PC's clock",
    "value": "pc"
   }
  ]
 },
 "autonext": {
  "order": 8,
  "text": "Choose the next city by itself, a minute after arriving",
  "type": "bool",
  "value": false
 },
 "quality": {
  "order": 9,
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
 "weather": {
  "order": 6,
  "text": "Weather",
  "type": "combo",
  "value": "auto",
  "options": [
   {
    "label": "By the climate",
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
 }
};
