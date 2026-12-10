'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Eye, Pencil, Zap } from 'lucide-react'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { CandidateDetailSheet } from '@/components/admin/CandidateDetailSheet'
import { Avatar } from '@/components/admin/Avatar'
import { formatDate } from '@/lib/utils'
import { registrationLabel } from '@/lib/registration'
import type { Candidate } from '@/types/database'

export function CandidatesTable({ candidates, photoIds = [], canEdit = false }: { candidates: Candidate[]; photoIds?: string[]; canEdit?: boolean }) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [sheetMode, setSheetMode] = useState<'view' | 'edit'>('view')
  const selected = candidates.find((c) => c.id === selectedId) ?? null

  // Blijft de laatst geopende kandidaat tonen terwijl het paneel dichtschuift
  // (selectedId is dan al leeg, maar de content moet nog even zichtbaar blijven).
  const [lastSelected, setLastSelected] = useState<Candidate | null>(null)
  if (selected && selected !== lastSelected) {
    setLastSelected(selected)
  }

  return (
    <>
      <div className="overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-foreground/8">
        <Table>
          <TableHeader>
            <TableRow className="text-xs tracking-wider uppercase">
              <TableHead className="w-10">#</TableHead>
              <TableHead>Naam</TableHead>
              <TableHead>Registratienr</TableHead>
              <TableHead>Telefoon</TableHead>
              <TableHead>Woonplaats</TableHead>
              <TableHead>Geregistreerd</TableHead>
              <TableHead className="text-right">Acties</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {candidates.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                  Geen kandidaten gevonden.
                </TableCell>
              </TableRow>
            )}
            {candidates.map((candidate, i) => {
              const name = `${candidate.firstName} ${candidate.lastName}`
              return (
                <TableRow
                  key={candidate.id}
                  onClick={() => {
                    setSheetMode('view')
                    setSelectedId(candidate.id)
                  }}
                  className="cursor-pointer"
                >
                  <TableCell className="text-muted-foreground tabular-nums">{i + 1}</TableCell>
                  <TableCell>
                    <Link
                      href={`/admin/candidates/${candidate.id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center gap-3 hover:underline"
                    >
                      <Avatar name={name} size="sm" photoSrc={photoIds.includes(candidate.id) ? `/api/candidate-photo/${candidate.id}` : null} />
                      <span>
                        <span className="block font-medium text-foreground">{name}</span>
                        <span className="block text-xs text-muted-foreground">{candidate.email || '—'}</span>
                      </span>
                    </Link>
                  </TableCell>
                  <TableCell className="text-muted-foreground tabular-nums">{registrationLabel(candidate)}</TableCell>
                  <TableCell className="text-muted-foreground">{candidate.phone || '—'}</TableCell>
                  <TableCell className="text-muted-foreground">{candidate.residence || candidate.district || '—'}</TableCell>
                  <TableCell className="text-muted-foreground">{formatDate(candidate.createdAt)}</TableCell>
                  <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                    <span className="inline-flex gap-1">
                      {canEdit && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          title="Snel bewerken"
                          aria-label={`${name} snel bewerken`}
                          onClick={() => {
                            setSheetMode('edit')
                            setSelectedId(candidate.id)
                          }}
                        >
                          <Zap className="size-4" />
                        </Button>
                      )}
                      <Button variant="ghost" size="icon-sm" title="Details" nativeButton={false} render={<Link href={`/admin/candidates/${candidate.id}`} aria-label={`${name} bekijken`} />}>
                        <Eye className="size-4" />
                      </Button>
                      {canEdit && (
                        <Button variant="ghost" size="icon-sm" title="Volledig bewerken" nativeButton={false} render={<Link href={`/admin/candidates/${candidate.id}?bewerken=1`} aria-label={`${name} bewerken`} />}>
                          <Pencil className="size-4" />
                        </Button>
                      )}
                    </span>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      {lastSelected && (
        <CandidateDetailSheet
          key={`${lastSelected.id}-${sheetMode}`}
          candidate={lastSelected}
          initialMode={sheetMode}
          open={selectedId !== null}
          onOpenChange={(open) => {
            if (!open) setSelectedId(null)
          }}
        />
      )}
    </>
  )
}
