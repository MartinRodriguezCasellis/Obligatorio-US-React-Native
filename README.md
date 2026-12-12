<p align="center">
  <img src="assets/siga-logo.png" alt="SIGA" width="160" />
</p>

<h1 align="center">SIGA móvil</h1>

App de campo para registrar jornadas, eventos y fotos de las campañas agrícolas. Hecha con React Native y Expo. Usa la API del repositorio [Obligatorio--US-API-Blazor](https://github.com/MartinRodriguezCasellis/Obligatorio--US-API-Blazor), que tiene que estar corriendo (los pasos están en su README).

## Requisitos

Node.js 20 o más nuevo, un Android con **Expo Go** (SDK 58) y la PC y el teléfono en la misma red wifi.

## Cómo correrla

1. Levantar la API en la red local, desde `Api/ApiObligatorio/ApiObligatorio` del otro repo:

```powershell
dotnet run --launch-profile http --urls http://0.0.0.0:5121
```

2. En esta carpeta, instalar y configurar la IP de la PC (`ipconfig`, "Dirección IPv4"):

```powershell
npm ci
Copy-Item .env.example .env.local
```

Editar `.env.local`:

```
EXPO_PUBLIC_API_URL=http://192.168.1.25:5121
```

3. Iniciar y escanear el QR con Expo Go:

```powershell
npx expo start --go --lan --clear
```

4. Ingresar con un usuario Operario de los datos de prueba, por ejemplo `operario.esperanza@siga.local`.

La dirección del servidor también se puede cambiar desde la app, en **Configurar servidor**.

## Qué hace

Login y elección de empresa, navegación establecimiento → potrero → campaña, registro de jornadas y eventos (con mapa o GPS), fotos con la cámara y registro sin señal con envío manual desde **Sincronizar**.
