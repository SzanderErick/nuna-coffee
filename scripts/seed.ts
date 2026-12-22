import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

function loadEnvFile(file: string): void {
  if (!fs.existsSync(file)) return;
  const content = fs.readFileSync(file, 'utf8');
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq < 0) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    if (key && process.env[key] === undefined) process.env[key] = value;
  }
}

loadEnvFile(path.resolve(process.cwd(), '.env.local'));

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.');
  process.exit(1);
}

const admin = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

interface SeedOption {
  name: string;
  priceDeltaCents: number;
  isDefault: boolean;
  displayOrder: number;
}

interface SeedOptionGroup {
  name: string;
  selectionType: 'SINGLE' | 'MULTI';
  isRequired: boolean;
  minSelections: number;
  maxSelections: number;
  displayOrder: number;
  options: SeedOption[];
}

interface SeedProduct {
  name: string;
  slug: string;
  description: string;
  basePriceCents: number;
  displayOrder: number;
  isAvailable?: boolean;
  optionGroups: SeedOptionGroup[];
}

interface SeedCategory {
  name: string;
  slug: string;
  displayOrder: number;
  products: SeedProduct[];
}

const seedMenu: SeedCategory[] = [
  {
    name: 'Calientes',
    slug: 'calientes',
    displayOrder: 1,
    products: [
      {
        name: 'Espresso',
        slug: 'espresso',
        description: 'Café expreso corto y aromático.',
        basePriceCents: 1200,
        displayOrder: 1,
        optionGroups: [],
      },
      {
        name: 'Latte',
        slug: 'latte',
        description: 'Espresso con leche vaporizada.',
        basePriceCents: 2000,
        displayOrder: 2,
        optionGroups: [
          {
            name: 'Tamaño',
            selectionType: 'SINGLE' as const,
            isRequired: true,
            minSelections: 1,
            maxSelections: 1,
            displayOrder: 1,
            options: [
              { name: 'Regular', priceDeltaCents: 0, isDefault: true, displayOrder: 1 },
              { name: 'Grande', priceDeltaCents: 500, isDefault: false, displayOrder: 2 },
            ],
          },
          {
            name: 'Extras',
            selectionType: 'MULTI' as const,
            isRequired: false,
            minSelections: 0,
            maxSelections: 2,
            displayOrder: 2,
            options: [
              { name: 'Leche de avena', priceDeltaCents: 400, isDefault: false, displayOrder: 1 },
              { name: 'Shot extra', priceDeltaCents: 600, isDefault: false, displayOrder: 2 },
            ],
          },
        ],
      },
      {
        name: 'Café del Día',
        slug: 'cafe-del-dia',
        description: 'Nuestro café filtrado de la jornada.',
        basePriceCents: 1500,
        displayOrder: 3,
        optionGroups: [],
      },
    ],
  },
  {
    name: 'Fríos',
    slug: 'frios',
    displayOrder: 2,
    products: [
      {
        name: 'Cold Brew',
        slug: 'cold-brew',
        description: 'Café extraído en frío por 16 horas.',
        basePriceCents: 1800,
        displayOrder: 1,
        isAvailable: false,
        optionGroups: [],
      },
    ],
  },
  {
    name: 'Comida',
    slug: 'comida',
    displayOrder: 3,
    products: [
      {
        name: 'Sándwich de jamón',
        slug: 'sandwich-de-jamon',
        description: 'Pan artesanal con jamón y queso.',
        basePriceCents: 2200,
        displayOrder: 1,
        optionGroups: [],
      },
    ],
  },
  {
    name: 'Granos',
    slug: 'granos',
    displayOrder: 4,
    products: [
      {
        name: 'Café en grano 250 g',
        slug: 'cafe-en-grano-250g',
        description: 'Tueste medio de origen boliviano.',
        basePriceCents: 6500,
        displayOrder: 1,
        optionGroups: [],
      },
    ],
  },
];

async function seed(): Promise<void> {
  for (const category of seedMenu) {
    const { data: cat, error: catError } = await admin
      .from('categories')
      .upsert(
        {
          name: category.name,
          slug: category.slug,
          display_order: category.displayOrder,
          is_active: true,
        },
        { onConflict: 'slug' },
      )
      .select('id')
      .single();
    if (catError || !cat) throw new Error(`Category ${category.slug}: ${catError?.message}`);

    for (const product of category.products) {
      const { data: prod, error: prodError } = await admin
        .from('products')
        .upsert(
          {
            category_id: cat.id,
            name: product.name,
            slug: product.slug,
            description: product.description,
            base_price_cents: product.basePriceCents,
            display_order: product.displayOrder,
            is_available: product.isAvailable ?? true,
            is_active: true,
          },
          { onConflict: 'slug' },
        )
        .select('id')
        .single();
      if (prodError || !prod) throw new Error(`Product ${product.slug}: ${prodError?.message}`);

      for (const group of product.optionGroups) {
        const { data: existingGroup } = await admin
          .from('option_groups')
          .select('id')
          .eq('product_id', prod.id)
          .eq('name', group.name)
          .maybeSingle();

        let groupId = existingGroup?.id as string | undefined;
        if (groupId) {
          const { error } = await admin
            .from('option_groups')
            .update({
              selection_type: group.selectionType,
              is_required: group.isRequired,
              min_selections: group.minSelections,
              max_selections: group.maxSelections,
              display_order: group.displayOrder,
              is_active: true,
            })
            .eq('id', groupId);
          if (error) throw new Error(`OptionGroup ${group.name}: ${error.message}`);
        } else {
          const { data: created, error } = await admin
            .from('option_groups')
            .insert({
              product_id: prod.id,
              name: group.name,
              selection_type: group.selectionType,
              is_required: group.isRequired,
              min_selections: group.minSelections,
              max_selections: group.maxSelections,
              display_order: group.displayOrder,
            })
            .select('id')
            .single();
          if (error || !created) throw new Error(`OptionGroup ${group.name}: ${error?.message}`);
          groupId = created.id;
        }

        for (const option of group.options) {
          const { data: existingOption } = await admin
            .from('options')
            .select('id')
            .eq('option_group_id', groupId)
            .eq('name', option.name)
            .maybeSingle();
          const payload = {
            option_group_id: groupId,
            name: option.name,
            price_delta_cents: option.priceDeltaCents,
            is_default: option.isDefault,
            is_available: true,
            is_active: true,
            display_order: option.displayOrder,
          };
          if (existingOption?.id) {
            const { error } = await admin.from('options').update(payload).eq('id', existingOption.id);
            if (error) throw new Error(`Option ${option.name}: ${error.message}`);
          } else {
            const { error } = await admin.from('options').insert(payload);
            if (error) throw new Error(`Option ${option.name}: ${error.message}`);
          }
        }
      }
    }
  }

  const whatsapp = process.env.SEED_WHATSAPP_NUMBER ?? '+59171234567';
  const { error: settingsError } = await admin.from('store_settings').upsert(
    {
      id: 1,
      store_name: 'Nuna Coffee',
      address: 'Renato Prada 20, entre Eduardo Pérez y G. Pacheco',
      whatsapp_number: whatsapp,
      accepting_orders: true,
      delivery_enabled: false,
      delivery_enabled_at: null,
      creator_name: 'Perfil del Creador — Nuna Coffee',
      creator_bio:
        'Detrás de Nuna Coffee hay una persona apasionada por el café de especialidad, los detalles y el servicio cercano en Potosí.',
    },
    { onConflict: 'id' },
  );
  if (settingsError) throw new Error(`Store settings: ${settingsError.message}`);

  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? 'admin@nunacoffee.local';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'change-me-local-admin-password';

  const { data: usersData } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  const existing = usersData?.users?.find((user) => user.email?.toLowerCase() === adminEmail.toLowerCase());
  if (!existing) {
    const { error: createError } = await admin.auth.admin.createUser({
      email: adminEmail,
      password: adminPassword,
      email_confirm: true,
    });
    if (createError) throw new Error(`Admin user: ${createError.message}`);
  }

  console.log('Seed completed (idempotent).');
}

seed().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
