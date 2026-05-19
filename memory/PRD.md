# Finca Bodega - PRD

## Overview
Aplicació mòbil (React Native / Expo) per a la gestió integral d'una bodega de vi en català. Permet portar el control de verema, lots de producció, additius, moviments, embotellats, neteja, vendes i exportar tot a un fitxer Excel multi-pestanya.

## Stack
- Frontend: Expo SDK 54 + Expo Router (file-based), TypeScript
- Backend: FastAPI + Motor (MongoDB)
- Idioma UI: Català
- Sense autenticació (app personal)

## Estructura de Navegació
- **Bottom tabs**: Inici, Producció, Estoc, Més
- **Pantalles secundàries** (des de "Més"): Verema, Embotellat, Neteja, Vendes, Exportació
- **Detall lot**: `/lot/[id]` amb subtabs Additius + Moviments

## Endpoints
- CRUD: `/api/veremes`, `/api/lots`, `/api/additius`, `/api/moviments`, `/api/embotellats`, `/api/neteja`, `/api/vendes`
- Agregats: `/api/stock/granel`, `/api/stock/embotellat`, `/api/dashboard`
- Export: `/api/export/excel` (StreamingResponse xlsx amb 9 pestanyes)

## Models Mongo
veremes, lots, additius, moviments, embotellats, neteja, vendes (tots amb `id` UUID, `_id` exclòs sempre de les respostes)

## Càlculs clau
- Litres actuals d'un lot = inicials + Σ moviments − Σ embotellats
- Ampolles actuals d'un embotellat = inicials − Σ vendes
- Marge mes = ingressos − (quantitat × cost_unitari de l'embotellat)
- Alertes: granel < 50 L o embotellat < 12 ampolles

## Disseny
Personality "Editorial Mobile" - tons vinosos (`#7A282E`), beige (`#FDFBF7`), tipografia elegant. Imatge hero a Dashboard. Cards amb shadow 0. Phosphor/Ionicons. Haptics activats.

## Smart Business Enhancement
Exportació Excel multi-pestanya inclou full d'Estoc actual calculat, permetent a la bodega tenir un backup contable sense intervenció extra.
