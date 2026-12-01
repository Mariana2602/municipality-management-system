import { Prisma } from "@/app/generated/prisma/client"
import { prisma } from "@/app/lib/db"
import { PetSchema } from "@/app/lib/schemas/validations"
import { NextResponse } from "next/server"

export async function GET( request: Request ) {
  const { searchParams } = new URL(request.url)
  const petFilter: Prisma.petWhereInput = {}
  const params = Object.fromEntries(searchParams.entries());

  (Object.keys(params) as Array<keyof Prisma.petWhereInput>).forEach((key) => {
    const value = params[key as string];
    if (!value) return;
    if (key === 'birthdate') {
      petFilter.birthdate = new Date(value);
    } 
    else if (key === 'citizen_id' || key === 'created_by' || key === 'updated_by') {
      petFilter[key] = parseInt(value);
    } 
    else if (key === 'is_missing') {
      petFilter.is_missing = value === 'true';
    } 
    else {
      const field = key as keyof Prisma.petWhereInput;
      (petFilter as Record<string, unknown>)[field] = { 
        contains: value, 
        mode: 'insensitive' 
      }
    }
  })

  try {
    const pets = await prisma.pet.findMany({
      where: petFilter,
      include: {
        owner: true
      }
    })

    const response = pets.map(pet => ({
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
      updated_at: pet.updated_at,
      created_by: pet.created_by,
      updated_by: pet.updated_by,
      citizen_id: pet.citizen_id,
      owner: pet.owner ? `${pet.owner.first_name} ${pet.owner.last_name}` : null,
    }))

    return NextResponse.json(response)
  } catch (error) {
    if (error instanceof Error) {
      console.error({ error: "Internal server error" }, error.message )
    }
    return NextResponse.json({ error: "Error fetching users" }, { status: 500 })
  }
}

export async function POST( request: Request ) {
  const body = await request.json()
  const validatedDataPets = PetSchema.parse(body)

  if (!validatedDataPets) {
    return NextResponse.json({ error: "Invalid pet data" }, { status: 400 })
  }
  try {
    const newPet = await prisma.pet.create({
      data: { 
        ...validatedDataPets
      }
    })
    return NextResponse.json(newPet, { status: 201 })
  } catch (error) {
    if (error instanceof Error) {
      console.error("Error message:", error.message);
    }
    return NextResponse.json({ error: "Error fetching pets" }, { status: 500 })
  }
}