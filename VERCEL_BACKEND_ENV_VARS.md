# Vercel Backend Environment Variables

After deploying your backend to Vercel, you need to set these environment variables in your Vercel dashboard:

## Required Environment Variables

1. **NODE_ENV** = `production`
2. **MONGODB_URI** = `mongodb+srv://your-username:your-password@your-cluster.mongodb.net/memora?retryWrites=true&w=majority`
3. **JWT_SECRET** = `your-super-secure-jwt-secret-for-production`
4. **JWT_REFRESH_SECRET** = `your-super-secure-refresh-secret-for-production`
5. **JWT_EXPIRE** = `24h`
6. **JWT_REFRESH_EXPIRE** = `7d`
7. **FRONTEND_URL** = `https://your-frontend-domain.vercel.app` (will be updated after frontend deployment)
8. **BCRYPT_SALT_ROUNDS** = `12`
9. **RATE_LIMIT_WINDOW_MS** = `900000`
10. **RATE_LIMIT_MAX_REQUESTS** = `100`

## How to Set Environment Variables in Vercel:

1. Go to your Vercel dashboard
2. Select your backend project
3. Go to Settings → Environment Variables
4. Add each variable with its value
5. Make sure to set them for "Production" environment
6. Redeploy your project after adding variables

## Generate Secure JWT Secrets:

You can generate secure secrets using Node.js:

```javascript
// Run this in Node.js console
require('crypto').randomBytes(64).toString('hex')
```

Or use online generators like: https://generate-secret.vercel.app/64

## MongoDB Atlas Connection String:

Replace these placeholders in your MongoDB URI:
- `your-username`: Your MongoDB Atlas username
- `your-password`: Your MongoDB Atlas password  
- `your-cluster`: Your cluster name (e.g., memora-cluster.xxxxx)
