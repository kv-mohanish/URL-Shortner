QuickLink: A Modern Node.js URL Shortener
QuickLink is a feature-rich URL shortener built with Node.js, Express, and Google Firestore. It's designed as a portfolio project to showcase full-stack development skills and is optimized for easy deployment on Vercel.

Features
Shorten URLs: Quickly generate short, unique links.

RESTful API: A clean API for creating short links.

Link Analytics: Track the total number of clicks for each link.

Click History: View a log of timestamps, referrers, and IP addresses for each click.

QR Code Generation: Automatically generate a QR code for every shortened link.

Rate Limiting: Protects the API from spam and abuse.

Serverless-Ready: Built from the ground up to be deployed on serverless platforms like Vercel.

Modern UI: A clean, responsive, and user-friendly interface built with Tailwind CSS.

Tech Stack
Backend: Node.js, Express.js

Database: Google Firestore (NoSQL, Serverless)

Frontend: EJS (Embedded JavaScript templates), Tailwind CSS

Deployment: Vercel

Setup & Deployment
Follow these steps to get the project running locally and deploy it to Vercel.

1. Prerequisites
Node.js (v16 or later)

Git

A Google Cloud/Firebase project

2. Local Setup
Clone the repository:

git clone <your-repo-url>
cd url-shortener-portfolio

Install dependencies:

npm install

Set up Firebase:

Go to your Firebase project settings > Service accounts.

Click "Generate new private key" and download the JSON file.

Do not commit this file to Git!

Copy the contents of the downloaded JSON file.

Create an environment file:

Create a file named .env in the root of the project.

Add the following line, pasting the JSON content you copied:

FIREBASE_SERVICE_ACCOUNT_JSON='{"type": "service_account", "project_id": "...", ...}'

Note: The entire JSON object must be on a single line, enclosed in single quotes.

Run the development server:

npm run dev

The application will be available at http://localhost:3000.

3. Vercel Deployment
Push your code to a GitHub/GitLab/Bitbucket repository.

Import the project in Vercel:

Log in to your Vercel account and click "Add New... > Project".

Select your Git repository.

Configure the project:

Vercel should automatically detect that it's a Node.js project. The settings in vercel.json will handle the build configuration.

Go to the "Environment Variables" section in your Vercel project settings.

Add a new environment variable:

Name: FIREBASE_SERVICE_ACCOUNT_JSON

Value: Paste the entire contents of your Firebase service account JSON file here (the same one you used for the .env file).

Deploy:

Click the "Deploy" button. Vercel will build and deploy your application. You'll get a public URL once it's done!