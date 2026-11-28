@echo off
cd /d D:\sueman\unityteck-_-multi-store-e-commerce-saas\unityteck-_-multi-store-e-commerce-saas
node scripts/build-and-hot-checkout.mjs --target=flowers > .deploy-manifests\build-flowers-full.log 2> .deploy-manifests\build-flowers-full.err
echo EXIT=%ERRORLEVEL%>> .deploy-manifests\build-flowers-full.log
