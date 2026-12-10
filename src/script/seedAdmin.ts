import { prisma } from "../lib/prisma.js";
import { UserRole } from "../middleware/auth.js";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

async function seedAdmin() {
  try {
    console.log("********** Admin Seeding Started.......");

    const name = requireEnv("ADMIN_NAME");
    const email = requireEnv("ADMIN_EMAIL");
    const password = requireEnv("ADMIN_PASSWORD");
    const appUrl = requireEnv("APP_URL");
    const authUrl = requireEnv("BETTER_AUTH_URL");

    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    // if (existingUser) {
    //   await prisma.user.update({
    //     where: {email},
    //     data: {
    //       password: password
    //     }
    //   })
    // }

    if(existingUser){
      throw new Error("user alredy exist")
    }

    const headers = new Headers({
      "Content-Type": "application/json",
      Origin: appUrl,
    });

    const signupAdmin = await fetch(`${authUrl}/api/auth/sign-up/email`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        name,
        email,
        password,
      }),
    });

    const responseText = await signupAdmin.text();

    if (!signupAdmin.ok) {
      throw new Error(
        `Seed signup failed: ${signupAdmin.status} ${signupAdmin.statusText} - ${responseText}`
      );
    }

    if(signupAdmin.ok){
      await prisma.user.update({
        where: { email },
        data: {
          emailVerified: true,
          role: UserRole.ADMIN,
        },
      });
    }

    console.log("Email verified and ADMIN role assigned.");
    console.log("Admin seeded successfully:", responseText);
  } catch (error) {
    console.error("Admin seeding error:", error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

seedAdmin();