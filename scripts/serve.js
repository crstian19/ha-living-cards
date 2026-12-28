import page from '../demo/index.html';

const server = Bun.serve({ port: Number(process.env.PORT || 4173), hostname: '127.0.0.1', development: false, routes: { '/': page } });
console.log(`Demo on ${server.url}`);
