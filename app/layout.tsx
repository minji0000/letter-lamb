import type { Metadata } from "next";
import "./globals.css";
export const metadata:Metadata={
 title:"소곤소곤 | 나만의 비밀 방명록",
 description:"작은 마음을 담아, 너에게만 전하는 비밀 쪽지.",
 icons:{icon:"/lamb-icon.png"},
 robots:{index:false,follow:false},
};
export default function RootLayout({children}:{children:React.ReactNode}){
 return <html lang="ko"><body>{children}</body></html>;
}
