const headers=[
  {key:'Content-Security-Policy',value:"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; worker-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"},
  {key:'X-Content-Type-Options',value:'nosniff'},
  {key:'Referrer-Policy',value:'no-referrer'},
  {key:'Cache-Control',value:'no-store'}
];
export default {
  poweredByHeader:false,
  async rewrites(){return {beforeFiles:[],afterFiles:[{source:'/',destination:'/index.html'}],fallback:[]};},
  async headers(){return [{source:'/:path*',headers}];}
};
