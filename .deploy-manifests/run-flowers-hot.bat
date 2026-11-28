@echo off
cd /d D:\sueman\unityteck-_-multi-store-e-commerce-saas\unityteck-_-multi-store-e-commerce-saas
set SOUQ_SKIP_DEPLOY_LOCK=1
node scripts/hot-upload-checkout-ui.mjs --target=flowers > .deploy-manifests\flowers-hot.log 2> .deploy-manifests\flowers-hot.err
echo EXIT=%ERRORLEVEL%>> .deploy-manifests\flowers-hot.log
