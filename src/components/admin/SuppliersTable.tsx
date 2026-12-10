import Link from 'next/link'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Eye, Pencil } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { QuickSupplierEdit } from '@/components/admin/QuickCrmForms'
import type { Supplier } from '@/types/database'

const KIND_LABELS: Record<Supplier['kind'], string> = {
  medical: 'Medisch',
  staffing: 'Uitzendbureau',
  insurance: 'Verzekering',
  training: 'Training',
  government: 'Overheid',
  other: 'Overig',
}

export function SuppliersTable({ suppliers, canEdit = false }: { suppliers: Supplier[]; canEdit?: boolean }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Naam</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Contactpersoon</TableHead>
            <TableHead className="text-right">Acties</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {suppliers.length === 0 && (
            <TableRow>
              <TableCell colSpan={4} className="py-6 text-center text-muted-foreground">
                Geen leveranciers/relaties gevonden.
              </TableCell>
            </TableRow>
          )}
          {suppliers.map((supplier) => (
            <TableRow key={supplier.id}>
              <TableCell>
                <Link href={`/admin/suppliers/${supplier.id}`} className="font-medium text-foreground hover:underline">
                  {supplier.name}
                </Link>
              </TableCell>
              <TableCell>
                <Badge variant="outline">{KIND_LABELS[supplier.kind]}</Badge>
              </TableCell>
              <TableCell className="text-muted-foreground">{supplier.contactName || '—'}</TableCell>
              <TableCell className="text-right">
                <span className="inline-flex gap-1">
                  {canEdit && (
                    <QuickSupplierEdit supplier={supplier} />
                  )}
                  <Button variant="ghost" size="icon-sm" title="Details" nativeButton={false} render={<Link href={`/admin/suppliers/${supplier.id}`} aria-label={`${supplier.name} bekijken`} />}>
                    <Eye className="size-4" />
                  </Button>
                  {canEdit && (
                    <Button variant="ghost" size="icon-sm" title="Volledig bewerken" nativeButton={false} render={<Link href={`/admin/suppliers/${supplier.id}#bewerken`} aria-label={`${supplier.name} bewerken`} />}>
                      <Pencil className="size-4" />
                    </Button>
                  )}
                </span>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
