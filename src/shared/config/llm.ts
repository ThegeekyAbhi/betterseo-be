import 'dotenv/config';
import { AzureOpenAI } from 'openai';

const gpt = new AzureOpenAI({
  apiKey: process.env.GPT_API_KEY,
  endpoint: process.env.GPT_ENDPOINT,
  apiVersion: process.env.GPT_API_VERSION!,
  deployment: process.env.GPT_DEPLOYMENT_NAME!,
});

const groq3Mini = new AzureOpenAI({
  apiKey: process.env.GROQ_API_KEY,
  endpoint: process.env.GROQ_ENDPOINT,
  apiVersion: process.env.GROQ_API_VERSION,
  deployment: process.env.GROQ_DEPLOYMENT_NAME!,
});

const llama = new AzureOpenAI({
  apiKey: process.env.LLAMA_API_KEY,
  endpoint: process.env.LLAMA_END_POINT,
  apiVersion: process.env.GPT_API_VERSION,
  deployment: process.env.LLAMA_DEPLOYMENT_NAME!,
});

export { gpt, groq3Mini, llama };
