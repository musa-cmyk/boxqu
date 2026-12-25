import info from '../../../meta/info.json';

export const GET = () => new Response(JSON.stringify(info), { headers: { 'Content-Type': 'application/json' } });
