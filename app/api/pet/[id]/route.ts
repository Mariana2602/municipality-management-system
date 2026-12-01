import { prisma } from "@/app/lib/db"
import { PetPatchSchema } from "@/app/lib/schemas/validations"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const petId = Number(id)
    if (Number.isNaN(petId)) {
      return NextResponse.json({ error: "ID inválido" }, { status: 400 })
    }

    const pet = await prisma.pet.findUnique({
      where: { pet_id: petId },
      include: {
        owner: {
          select: {
            citizen_id: true,
            first_name: true,
            last_name: true,
            phone_number: true,
          },
        },
      },
    })

    if (!pet) {
      return NextResponse.json({ error: "Mascota no encontrada" }, { status: 404 })
    }

    return NextResponse.json({
      pet_id: pet.pet_id,
      name: pet.name,
      species: pet.species,
      breed: pet.breed,
      birthdate: pet.birthdate,
      sex: pet.sex,
      vaccination_status: pet.vaccination_status,
      qr_card: pet.qr_card,
      description: pet.description,
      status: pet.status,
      is_missing: pet.is_missing,
      created_at: pet.created_at,
      owner: {
        citizen_id: pet.owner.citizen_id,
        first_name: pet.owner.first_name,
        last_name: pet.owner.last_name,
        phone_number: pet.owner.phone_number,
      },
    })
  } catch (error) {
    if (error instanceof Error) console.error("GET /api/pet/[id]:", error.message)
    return NextResponse.json({ error: "Internal server error." }, { status: 500 })
  }
}

export async function DELETE( request: Request, 
  { params }: { params: Promise<{ id: string }>} ) {
  try {
    const { id } = await params

    const eliminatedPet = await prisma.pet.delete({
      where: { pet_id: parseInt(id) }
    })

    return NextResponse.json({
      message: "Eliminated successful",
      pet: eliminatedPet
    })

  } catch (error) {
    if (error instanceof Error) {
      console.log("Message error:", error.message)
    }
    return NextResponse.json({ error: "Internal server error."})
  }
}

export async function PATCH( request: Request,
  { params }: { params: Promise<{ id: string }>}
 ) {
  try {
    const { id } = await params
    const body = await request.json()

    const validatedPet = PetPatchSchema.parse(body)

    const petUpdate = await prisma.pet.update({
      where: { pet_id: parseInt(id) },
      data: {
        ...validatedPet,
        updated_at: new Date()
      }
    })

    return NextResponse.json({
      message: "Update successful",
      pet: petUpdate
    })

  } catch (error) {
    if (error instanceof Error) {
      console.log("Error message:", error.message)
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}