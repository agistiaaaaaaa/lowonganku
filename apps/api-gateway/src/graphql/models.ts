import { Field, Float, ID, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class Perusahaan {
  @Field(() => ID) id: string;
  @Field() name: string;
  @Field({ nullable: true }) industry?: string;
  @Field({ nullable: true }) city?: string;
  @Field({ nullable: true }) website?: string;
  @Field({ nullable: true }) description?: string;
}

@ObjectType()
export class Kategori {
  @Field(() => ID) id: string;
  @Field() name: string;
  @Field() slug: string;
}

@ObjectType()
export class Persyaratan {
  @Field(() => ID) id: string;
  @Field() type: string;
  @Field() description: string;
}

@ObjectType()
export class Lowongan {
  @Field(() => ID) id: string;
  @Field() title: string;
  @Field({ nullable: true }) description?: string;
  @Field() location: string;
  @Field() employmentType: string;
  @Field(() => Int, { nullable: true }) salaryMin?: number;
  @Field(() => Int, { nullable: true }) salaryMax?: number;
  @Field() status: string;
  @Field({ nullable: true }) deadline?: string;
  @Field() createdAt: string;
  @Field() companyId: string;
  @Field(() => Kategori, { nullable: true }) category?: Kategori;
  @Field(() => [Persyaratan]) requirements: Persyaratan[];
  /** Di-resolve terpisah melalui service-lowongan (/perusahaan/:id). */
  @Field(() => Perusahaan) perusahaan: Perusahaan;
}

@ObjectType()
export class LowonganPage {
  @Field(() => [Lowongan]) items: Lowongan[];
  @Field(() => Int) total: number;
  @Field(() => Int) page: number;
  @Field(() => Int) limit: number;
}

@ObjectType()
export class Pendidikan {
  @Field(() => ID) id: string;
  @Field() institution: string;
  @Field() level: string;
  @Field({ nullable: true }) major?: string;
  @Field(() => Int) startYear: number;
  @Field(() => Int, { nullable: true }) endYear?: number;
  @Field(() => Float, { nullable: true }) gpa?: number;
}

@ObjectType()
export class Keahlian {
  @Field(() => ID) id: string;
  @Field() name: string;
  @Field() level: string;
}

@ObjectType()
export class Resume {
  @Field(() => ID) id: string;
  @Field() title: string;
  @Field() fileUrl: string;
  @Field() isPrimary: boolean;
}

@ObjectType()
export class PencariProfil {
  @Field(() => ID) id: string;
  @Field() email: string;
  @Field() fullName: string;
  @Field({ nullable: true }) phone?: string;
  @Field({ nullable: true }) city?: string;
  @Field({ nullable: true }) summary?: string;
  @Field(() => [Pendidikan]) educations: Pendidikan[];
  @Field(() => [Keahlian]) skills: Keahlian[];
  @Field(() => [Resume]) resumes: Resume[];
}

@ObjectType()
export class RiwayatStatus {
  @Field(() => ID) id: string;
  @Field({ nullable: true }) fromStatus?: string;
  @Field() toStatus: string;
  @Field({ nullable: true }) note?: string;
  @Field() changedByRole: string;
  @Field() changedAt: string;
}

@ObjectType()
export class Lamaran {
  @Field(() => ID) id: string;
  @Field() status: string;
  @Field() seekerId: string;
  @Field() vacancyId: string;
  @Field({ nullable: true }) coverLetter?: string;
  @Field() appliedAt: string;
  @Field(() => [RiwayatStatus]) histories: RiwayatStatus[];
  /** Dari service-pencari */
  @Field(() => PencariProfil) pencari: PencariProfil;
  /** Dari service-lowongan (beserta perusahaan) */
  @Field(() => Lowongan) lowongan: Lowongan;
}
