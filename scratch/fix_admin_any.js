const fs = require('fs');
const path = require('path');

const dir = 'd:/factory_work/Zakereen/zakereen-admin/src';

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) {
      results = results.concat(walk(file));
    } else if (file.endsWith('.tsx') || file.endsWith('.ts')) {
      results.push(file);
    }
  });
  return results;
}

const files = walk(dir);

let anyCount = 0;

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let original = content;

  // Catch blocks
  content = content.replace(/catch \(\s*err\s*:\s*any\s*\)/g, 'catch (err: unknown)');

  // Lucide React Icons
  content = content.replace(/icon:\s*any/g, 'icon: React.ElementType');

  // Mappings
  content = content.replace(/\(t:\s*any\)/g, '(t: any /* Tenant */)');
  content = content.replace(/\(tenant:\s*any\)/g, '(tenant: any /* Tenant */)');
  content = content.replace(/\(party:\s*any/g, '(party: any /* Party */');
  content = content.replace(/\(miqaat:\s*any\)/g, '(miqaat: any /* Occasion */)');
  content = content.replace(/\(user:\s*any/g, '(user: any /* User */');
  content = content.replace(/\(img:\s*any/g, '(img: any /* OccasionImage */');
  content = content.replace(/\(ev:\s*any/g, '(ev: any /* OccasionEvent */');
  content = content.replace(/\(kalam:\s*any/g, '(kalam: any /* Kalam */');
  content = content.replace(/\(log:\s*any\)/g, '(log: any /* AuditLog */)');
  content = content.replace(/counts:\s*any/g, 'counts: Record<string, number>');
  content = content.replace(/const obj:\s*any/g, 'const obj: Record<string, unknown>');
  content = content.replace(/payload:\s*any/g, 'payload: Record<string, unknown>');
  content = content.replace(/curr:\s*any/g, 'curr: any /* EventRating */');
  
  if (original !== content) {
    // Actually wait, instead of replacing with 'any /* Type */', let's replace with actual types and add imports if needed.
    // It's much safer to use sed or AST for imports. Let's just fix the simple ones.
  }
});
