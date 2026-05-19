# 🍷 Guia de desplegament GRATUÏT — Finca Bodega

Aquesta guia t'explica pas a pas com publicar la teva app **24/7 i totalment gratis** fent servir tres serveis gratuïts.

**Resum:**
- **MongoDB Atlas** → base de dades (gratis, 512 MB)
- **Render.com** → backend FastAPI (gratis)
- **Vercel** → frontend web (gratis)

Temps total: ~30 minuts. Sense codi, només seguir passos al navegador.

---

## 📋 Prerequisits

- 1 compte de GitHub (gratis): https://github.com/signup
- Estar al teu workspace d'Emergent

---

## PAS 1 — Guardar el codi a GitHub

1. Al workspace d'Emergent, dalt a la dreta, clica **"Save to GitHub"**
2. Connecta el teu compte de GitHub si encara no ho has fet
3. Tria un nom (ex: `finca-bodega`) i clica **"Create repository"**
4. Ja tens el codi a `github.com/EL_TEU_USUARI/finca-bodega`

---

## PAS 2 — Crear la base de dades a MongoDB Atlas (gratis)

1. Ves a: https://www.mongodb.com/cloud/atlas/register
2. Crea un compte (pots fer servir Google)
3. Quan et pregunti, tria:
   - **Deployment Type**: `M0` (FREE)
   - **Provider**: AWS
   - **Region**: la més propera (ex: `Frankfurt`)
   - **Cluster Name**: `finca-bodega` (o el que vulguis)
4. Clica **"Create Deployment"**
5. Et demanarà crear un usuari:
   - **Username**: `bodega_admin`
   - **Password**: genera'n una forta i **GUARDA-LA**
   - Clica **"Create User"**
6. A "Where would you like to connect from?", tria **"Cloud Environment"** i afegeix `0.0.0.0/0` (permet connexions des de qualsevol lloc — necessari per Render). Clica **"Add Entry"** i després **"Finish and Close"**.
7. Al panell del cluster, clica **"Connect"** → **"Drivers"** → idioma `Python`
8. Copia la **connection string**, té aquest format:
   ```
   mongodb+srv://bodega_admin:<password>@finca-bodega.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
9. Substitueix `<password>` per la contrasenya que vas guardar
10. **Guarda aquesta URL** — la necessitaràs al pas següent

---

## PAS 3 — Desplegar el backend a Render.com (gratis)

1. Ves a: https://render.com/register
2. Crea un compte amb GitHub (és el més ràpid)
3. Al dashboard, clica **"New +"** → **"Web Service"**
4. Connecta el repositori `finca-bodega` que has creat al PAS 1
5. Configura el servei:
   - **Name**: `finca-bodega-api`
   - **Region**: `Frankfurt` (o el més proper)
   - **Branch**: `main`
   - **Root Directory**: `backend`
   - **Runtime**: `Python 3`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `uvicorn server:app --host 0.0.0.0 --port $PORT`
   - **Instance Type**: `Free`
6. Baixa fins a **"Environment Variables"** i afegeix:
   - `MONGO_URL` = la URL que vas copiar al PAS 2
   - `DB_NAME` = `finca_bodega`
   - `PYTHON_VERSION` = `3.11`
7. Clica **"Create Web Service"**
8. Espera 3-5 minuts mentre es construeix. Quan veuràs "Live" en verd, ja està.
9. **Copia la URL del teu backend** (apareix dalt, format: `https://finca-bodega-api.onrender.com`)

**Verifica:** obre `https://finca-bodega-api.onrender.com/api/` al navegador. Hauries de veure `{"message":"Finca Bodega API"}`.

> ⚠️ El Render free dorm després de 15 min sense ús. La primera petició després pot trigar 30-60 segons en despertar-se. És normal.

---

## PAS 4 — Desplegar el frontend a Vercel (gratis)

1. Ves a: https://vercel.com/signup
2. Crea un compte amb GitHub
3. Al dashboard, clica **"Add New..."** → **"Project"**
4. Selecciona el repositori `finca-bodega`
5. Configura el projecte:
   - **Framework Preset**: `Other`
   - **Root Directory**: `frontend`
   - **Build Command**: deixa el que ve per defecte (s'agafa del `vercel.json`)
   - **Output Directory**: `dist`
6. Baixa fins a **"Environment Variables"** i afegeix:
   - **Name**: `EXPO_PUBLIC_BACKEND_URL`
   - **Value**: la URL del Render del PAS 3 (ex: `https://finca-bodega-api.onrender.com`)
7. Clica **"Deploy"**
8. Espera 2-5 minuts. Quan veuràs "Congratulations!", ja està.
9. **La teva URL pública**: `https://finca-bodega-XXX.vercel.app`

---

## ✅ Comparteix l'enllaç

Ja tens la teva app a Internet 24/7. Comparteix l'URL de Vercel amb qui vulguis.

Per afegir-la com a app al mòbil:
- Obre l'enllaç al mòbil
- Menú navegador → **"Afegir a pantalla d'inici"**

---

## 🔧 Problemes comuns

### "El backend triga molt a respondre la primera vegada"
És el Render free que dorm. Normal, espera 30-60 segons. Si vols evitar-ho, pots fer servir https://uptimerobot.com (gratis) per fer un ping cada 5 minuts al teu backend.

### "Error CORS al frontend"
El backend ja té CORS configurat per acceptar qualsevol origen. Si tens errors, verifica que `EXPO_PUBLIC_BACKEND_URL` està ben configurat a Vercel (sense barra `/` al final).

### "MongoDB no es connecta"
Verifica que has substituït `<password>` a la URL i que has afegit `0.0.0.0/0` a Network Access d'Atlas.

### "Les dades de prova no hi són"
Comença des de zero! Crea verema, lots, embotellats i vendes amb els botons `+` de l'app.

---

## 💰 Cost final: **0 €/mes**

| Servei | Cost | Limit free |
|---|---|---|
| GitHub | Gratis | Il·limitat |
| MongoDB Atlas M0 | Gratis | 512 MB |
| Render.com | Gratis | 750 h/mes (dorm sense ús) |
| Vercel | Gratis | 100 GB tràfic/mes |

Suficient per a una bodega petita/mitjana. 🍇

---

## 🆘 Si et bloqueges

Torna a Emergent i digues-me on t'has quedat. T'ajudo amb el pas concret.
