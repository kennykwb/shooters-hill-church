'use strict';
// Only fixed server-side role names may address credential objects.
function path(role) {
  if (!['pastor','admin'].includes(role)) throw new Error('Unknown account');
  return 'church-staff-v1/'+role+'.json';
}
exports.read = async role => {
  const {get} = await import('@vercel/blob');
  const result = await get(path(role),{access:'private',useCache:false,abortSignal:AbortSignal.timeout(8000)});
  if (result === null) return null;
  if (result.statusCode !== 200 || !result.stream) throw new Error('Credential storage unavailable');
  return new Response(result.stream).json();
};
exports.create = async (role,credential) => {
  const {put} = await import('@vercel/blob');
  await put(path(role),JSON.stringify(credential),{access:'private',addRandomSuffix:false,allowOverwrite:false,contentType:'application/json',abortSignal:AbortSignal.timeout(8000)});
};
