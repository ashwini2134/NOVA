import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'connect_data.json');

// Realistic MVSR seed data to populate the platform immediately
const SEED_DATA = {
  profiles: [
    {
      id: "P_1",
      name: "Eshank Chakravarthy",
      rollNo: "245122733001",
      email: "245122733001@mvsrec.edu.in",
      phone: "9642200046",
      year: "3",
      department: "CSE",
      skills: ["React", "Node.js", "Express", "Tailwind CSS", "MongoDB"],
      bio: "CSE-NOVA Student Coordinator. Love building web applications, organizing tech events, and pairing up for late-night hackathons.",
      github: "https://github.com/eshank-c",
      linkedin: "https://linkedin.com/in/eshank-chakravarthy",
      isAvailable: true,
      createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
      vibes: 12,
      skillsEndorsements: { "React": 5, "Node.js": 3, "Express": 2, "Tailwind CSS": 4, "MongoDB": 1 },
      lookingFor: ["Hackathon partners", "AI teammates", "Startup collaborators"]
    },
    {
      id: "P_2",
      name: "Vishnu Sai Yadav",
      rollNo: "245122737012",
      email: "245122737012@mvsrec.edu.in",
      phone: "8008520760",
      year: "3",
      department: "IT",
      skills: ["Python", "Django", "Machine Learning", "FastAPI", "PostgreSQL"],
      bio: "NOVA Student Coordinator & tech enthusiast. Specialize in backend scaling and data models. Looking for frontend collaborators for upcoming sprints.",
      github: "https://github.com/vishnusai-y",
      linkedin: "https://linkedin.com/in/vishnusai-yadav",
      isAvailable: true,
      createdAt: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString(),
      vibes: 9,
      skillsEndorsements: { "Python": 4, "Django": 3, "Machine Learning": 4, "FastAPI": 2, "PostgreSQL": 1 },
      lookingFor: ["UI/UX Designers", "Hackathon partners", "Open source contributors"]
    },
    {
      id: "P_3",
      name: "Ananya Rao",
      rollNo: "245123735045",
      email: "245123735045@mvsrec.edu.in",
      phone: "9876543210",
      year: "2",
      department: "ECE",
      skills: ["UI/UX Design", "Figma", "HTML/CSS", "Adobe XD", "Wireframing"],
      bio: "Passionate UI/UX designer. I enjoy crafting modern glassmorphic web aesthetics and conducting user research. Seeking frontend engineers to bring designs to life.",
      github: "",
      linkedin: "https://linkedin.com/in/ananya-rao-design",
      isAvailable: true,
      createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
      vibes: 15,
      skillsEndorsements: { "UI/UX Design": 6, "Figma": 5, "HTML/CSS": 3 },
      lookingFor: ["Backend Developer", "Startup collaborators", "Hackathon partners"]
    },
    {
      id: "P_4",
      name: "Abhinav Reddy",
      rollNo: "245121733121",
      email: "245121733121@mvsrec.edu.in",
      phone: "7654321098",
      year: "4",
      department: "CSE",
      skills: ["Next.js", "TypeScript", "GraphQL", "Docker", "AWS"],
      bio: "Final year student. Full-stack developer with internship experience. Open to mentoring junior developers and working on impact projects for the college.",
      github: "https://github.com/abhinav-reddy",
      linkedin: "https://linkedin.com/in/abhinav-r",
      isAvailable: false,
      createdAt: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000).toISOString(),
      vibes: 18,
      skillsEndorsements: { "Next.js": 7, "TypeScript": 6, "GraphQL": 4, "Docker": 3, "AWS": 4 },
      lookingFor: ["AI teammates", "Mentor / Guidance", "Open source contributors"]
    }
  ],
  listings: [
    {
      id: "L_1",
      creatorEmail: "245122733001@mvsrec.edu.in",
      creatorName: "Eshank Chakravarthy",
      title: "Need ML Developer for Novathon Hackathon",
      description: "We are developing an AI-driven smart classroom feedback system for MVSR. We have a robust React dashboard ready, but need someone to help with model integration (sentiment analysis + OCR) and FastAPI endpoints.",
      projectType: "Hackathon",
      roleNeeded: "AI / ML Developer",
      skillsRequired: ["Python", "PyTorch", "FastAPI", "NLP"],
      contactInfo: "9642200046 (WhatsApp) / eshank@thenova.club",
      createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
      status: "open",
      interests: 3
    },
    {
      id: "L_2",
      creatorEmail: "245122737012@mvsrec.edu.in",
      creatorName: "Vishnu Sai Yadav",
      title: "Looking for UI/UX Designer for Event Organizer Platform",
      description: "Building an automated portal for college clubs to register events, display schedules, and coordinate team roles. I am handling the backend, but need a talented designer to create a dark-themed responsive UI mockup in Figma.",
      projectType: "Open Source",
      roleNeeded: "UI/UX Designer",
      skillsRequired: ["Figma", "Design Systems", "Prototyping"],
      contactInfo: "8008520760 (Call/Text)",
      createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      status: "open",
      interests: 1
    }
  ]
};

class ConnectService {
  constructor() {
    this.data = null;
    this.initialized = this.init();
  }

  /**
   * Ensures data directory and JSON database exist
   */
  async init() {
    try {
      // Ensure data directory exists
      await fs.mkdir(DATA_DIR, { recursive: true });

      try {
        const fileContent = await fs.readFile(DATA_FILE, 'utf-8');
        this.data = JSON.parse(fileContent);
        console.log(`[CONNECT DB] Loaded data successfully. Profiles: ${this.data.profiles?.length}, Listings: ${this.data.listings?.length}`);
      } catch (readError) {
        // File doesn't exist or is invalid, initialize with seed data
        console.log('[CONNECT DB] Creating database file with default seed data...');
        this.data = JSON.parse(JSON.stringify(SEED_DATA));
        await this.saveToFile();
      }
    } catch (err) {
      console.error('[CONNECT DB] Initialization error:', err);
      // Fallback in memory
      this.data = JSON.parse(JSON.stringify(SEED_DATA));
    }
  }

  /**
   * Write active data to local JSON file
   */
  async saveToFile() {
    try {
      await fs.writeFile(DATA_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (error) {
      console.error('[CONNECT DB] Error saving to file:', error);
    }
  }

  /**
   * Get profiles
   */
  async getProfiles() {
    await this.initialized;
    return this.data.profiles || [];
  }

  /**
   * Add/Update a profile
   */
  async upsertProfile(profileData) {
    await this.initialized;

    const email = profileData.email.toLowerCase().trim();
    const existingIndex = this.data.profiles.findIndex(p => p.email.toLowerCase() === email);

    const existing = existingIndex >= 0 ? this.data.profiles[existingIndex] : null;

    const profile = {
      id: existing ? existing.id : `P_${Date.now()}`,
      name: profileData.name.trim(),
      rollNo: profileData.rollNo.trim(),
      email: email,
      phone: profileData.phone.trim(),
      year: profileData.year,
      department: profileData.department,
      skills: Array.isArray(profileData.skills) ? profileData.skills : [],
      bio: profileData.bio ? profileData.bio.trim() : "",
      github: profileData.github ? profileData.github.trim() : "",
      linkedin: profileData.linkedin ? profileData.linkedin.trim() : "",
      isAvailable: profileData.isAvailable !== false,
      createdAt: existing ? existing.createdAt : new Date().toISOString(),
      vibes: existing ? (existing.vibes || 0) : 0,
      skillsEndorsements: existing ? (existing.skillsEndorsements || {}) : {},
      lookingFor: Array.isArray(profileData.lookingFor) ? profileData.lookingFor : []
    };

    if (existingIndex >= 0) {
      this.data.profiles[existingIndex] = profile;
      console.log(`[CONNECT DB] Updated profile for ${profile.name}`);
    } else {
      this.data.profiles.push(profile);
      console.log(`[CONNECT DB] Registered new profile for ${profile.name}`);
    }

    await this.saveToFile();
    return profile;
  }

  /**
   * Get listings
   */
  async getListings() {
    await this.initialized;
    return this.data.listings || [];
  }

  /**
   * Create a new teammate finder listing
   */
  async createListing(listingData) {
    await this.initialized;

    const listing = {
      id: `L_${Date.now()}`,
      creatorEmail: listingData.creatorEmail.toLowerCase().trim(),
      creatorName: listingData.creatorName.trim(),
      title: listingData.title.trim(),
      description: listingData.description.trim(),
      projectType: listingData.projectType,
      roleNeeded: listingData.roleNeeded,
      skillsRequired: Array.isArray(listingData.skillsRequired) ? listingData.skillsRequired : [],
      contactInfo: listingData.contactInfo.trim(),
      createdAt: new Date().toISOString(),
      status: "open",
      interests: 0
    };

    this.data.listings.push(listing);
    console.log(`[CONNECT DB] Created listing "${listing.title}" by ${listing.creatorName}`);

    await this.saveToFile();
    return listing;
  }

  /**
   * Increment/toggle interest for a listing
   */
  async incrementInterest(listingId) {
    await this.initialized;

    const index = this.data.listings.findIndex(l => l.id === listingId);
    if (index >= 0) {
      this.data.listings[index].interests = (this.data.listings[index].interests || 0) + 1;
      await this.saveToFile();
      console.log(`[CONNECT DB] Incremented interest for listing: ${listingId}. Total: ${this.data.listings[index].interests}`);
      return this.data.listings[index];
    }

    throw new Error('Listing not found');
  }

  /**
   * Increment vibes count for a profile
   */
  async incrementVibes(profileId) {
    await this.initialized;

    const index = this.data.profiles.findIndex(p => p.id === profileId);
    if (index >= 0) {
      this.data.profiles[index].vibes = (this.data.profiles[index].vibes || 0) + 1;
      await this.saveToFile();
      console.log(`[CONNECT DB] Incremented vibes for profile: ${profileId}. Total: ${this.data.profiles[index].vibes}`);
      return this.data.profiles[index];
    }

    throw new Error('Profile not found');
  }

  /**
   * Increment skill endorsement for a profile
   */
  async endorseSkill(profileId, skill) {
    await this.initialized;

    const index = this.data.profiles.findIndex(p => p.id === profileId);
    if (index >= 0) {
      const profile = this.data.profiles[index];
      if (!profile.skillsEndorsements) {
        profile.skillsEndorsements = {};
      }
      profile.skillsEndorsements[skill] = (profile.skillsEndorsements[skill] || 0) + 1;
      await this.saveToFile();
      console.log(`[CONNECT DB] Endorsed skill "${skill}" for profile ${profileId}. Total: ${profile.skillsEndorsements[skill]}`);
      return profile;
    }

    throw new Error('Profile not found');
  }
}

export default new ConnectService();
