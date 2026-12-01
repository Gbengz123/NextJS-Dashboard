// //Used to intercept a route and check wether you have a valid session or wether you are authorized to access a route 
// //runs on the edege runtime
// import NextAuth from 'next-auth';
// import { authConfig } from './auth.config';
 
// export default NextAuth(authConfig).auth;
 
// export const config = {
//   // https://nextjs.org/docs/app/api-reference/file-conventions/proxy#matcher
//   matcher: ['/((?!api|_next/static|_next/image|.*\\.png$).*)'],
// };