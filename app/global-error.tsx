"use client";
import { Recovery } from "@/components/AppBoundary";
import "./globals.css";
export default function GlobalError({reset}:{error:Error & {digest?:string}; reset:()=>void}) { return <html lang="en"><body><Recovery retry={reset}/></body></html>; }
