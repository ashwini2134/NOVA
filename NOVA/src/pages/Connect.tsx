import React, { useState, useEffect } from 'react';

// Interfaces for Connect features
export interface StudentProfile {
  id: string;
  name: string;
  rollNo: string;
  email: string;
  phone: string;
  year: string;
  department: string;
  skills: string[];
  bio: string;
  github: string;
  linkedin: string;
  isAvailable: boolean;
  createdAt: string;
  vibes?: number;
  skillsEndorsements?: { [skill: string]: number };
  lookingFor?: string[];
}

export interface TeammateListing {
  id: string;
  creatorEmail: string;
  creatorName: string;
  title: string;
  description: string;
  projectType: string;
  roleNeeded: string;
  skillsRequired: string[];
  contactInfo: string;
  createdAt: string;
  status: string;
  interests: number;
}

const API_BASE_URL = import.meta.env.VITE_API_URL || '';

const LOOKING_FOR_OPTIONS = [
  "Hackathon partners",
  "AI teammates",
  "Open source contributors",
  "Startup collaborators",
  "UI/UX Designers",
  "Backend Developer",
  "Mentor / Guidance"
];

const Connect: React.FC = () => {
  // Tabs and general state
  const [activeTab, setActiveTab] = useState<'listings' | 'profiles' | 'analytics'>('listings');
  const [profiles, setProfiles] = useState<StudentProfile[]>([]);
  const [listings, setListings] = useState<TeammateListing[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Filters state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedDept, setSelectedDept] = useState<string>('All');
  const [selectedYear, setSelectedYear] = useState<string>('All');
  const [selectedProjectType, setSelectedProjectType] = useState<string>('All');
  const [selectedRole, setSelectedRole] = useState<string>('All');

  // Modals state
  const [showProfileModal, setShowProfileModal] = useState<boolean>(false);
  const [showListingModal, setShowListingModal] = useState<boolean>(false);

  // Form states
  const [profileForm, setProfileForm] = useState({
    name: '',
    rollNo: '',
    email: '',
    phone: '',
    year: '1',
    department: 'CSE',
    skillsInput: '',
    bio: '',
    github: '',
    linkedin: '',
    isAvailable: true,
    lookingFor: [] as string[]
  });

  const [listingForm, setListingForm] = useState({
    creatorEmail: '',
    creatorName: '',
    title: '',
    description: '',
    projectType: 'Hackathon',
    roleNeeded: 'Fullstack Developer',
    skillsInput: '',
    contactInfo: ''
  });

  const [formSubmitting, setFormSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  // Track user actions in this session to prevent spamming
  const [interestedIds, setInterestedIds] = useState<string[]>([]);
  const [vibeCheckedIds, setVibeCheckedIds] = useState<string[]>([]);
  const [endorsedSkillKeys, setEndorsedSkillKeys] = useState<string[]>([]);

  // Smart Matchmaker states
  const [matchQuery, setMatchQuery] = useState<string>('');
  const [matchDept, setMatchDept] = useState<string>('All');
  const [matchRole, setMatchRole] = useState<string>('All');
  const [matchLookingFor, setMatchLookingFor] = useState<string>('All');
  const [matchingResults, setMatchingResults] = useState<any[]>([]);
  const [hasSearchedMatch, setHasSearchedMatch] = useState<boolean>(false);

  // Load profiles and listings on mount
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    setErrorMsg(null);

    try {
      const [profilesRes, listingsRes] = await Promise.all([
        fetchWithTimeout(`${API_BASE_URL}/api/connect/profiles`),
        fetchWithTimeout(`${API_BASE_URL}/api/connect/listings`)
      ]);

      if (!profilesRes.ok || !listingsRes.ok) {
        const profilesText = await profilesRes.text();
        const listingsText = await listingsRes.text();
        throw new Error(`Fetch failed: profiles(${profilesRes.status}) ${profilesText} | listings(${listingsRes.status}) ${listingsText}`);
      }

      const profilesData = await profilesRes.json() as { success: boolean; profiles: StudentProfile[] };
      const listingsData = await listingsRes.json() as { success: boolean; listings: TeammateListing[] };

      if (profilesData.success) setProfiles(profilesData.profiles);
      if (listingsData.success) setListings(listingsData.listings);
    } catch (error: any) {
      console.error('Error fetching Connect data:', error);
      if (error.name === 'AbortError') {
        setErrorMsg('Connect request timed out. Please ensure the backend server is running and reachable.');
      } else {
        setErrorMsg(`Could not connect to the backend server. ${error.message}`);
      }
    } finally {
      setLoading(false);
    }
  };

  // Handle interest button click
  const handleInterestClick = async (id: string) => {
    if (interestedIds.includes(id)) return; // Only allow one click per session

    try {
      const response = await fetch(`${API_BASE_URL}/api/connect/listings/${id}/interest`, {
        method: 'POST'
      });

      if (response.ok) {
        const data = await response.json() as { success: boolean; listing: TeammateListing };
        if (data.success) {
          setListings(prev => prev.map(item => item.id === id ? data.listing : item));
          setInterestedIds(prev => [...prev, id]);
        }
      }
    } catch (err) {
      console.error('Error recording interest:', err);
    }
  };

  // Handle profile vibe check (recommendation)
  const handleVibeClick = async (profileId: string) => {
    if (vibeCheckedIds.includes(profileId)) return;

    try {
      const response = await fetch(`${API_BASE_URL}/api/connect/profiles/${profileId}/vibe`, {
        method: 'POST'
      });

      if (response.ok) {
        const data = await response.json() as { success: boolean; profile: StudentProfile };
        if (data.success) {
          setProfiles(prev => prev.map(p => p.id === profileId ? data.profile : p));
          setVibeCheckedIds(prev => [...prev, profileId]);
        }
      }
    } catch (err) {
      console.error('Error recording vibe check:', err);
    }
  };

  // Handle profile skill endorsement
  const handleEndorseClick = async (profileId: string, skill: string) => {
    const key = `${profileId}_${skill}`;
    if (endorsedSkillKeys.includes(key)) return;

    try {
      const response = await fetch(`${API_BASE_URL}/api/connect/profiles/${profileId}/endorse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ skill })
      });

      if (response.ok) {
        const data = await response.json() as { success: boolean; profile: StudentProfile };
        if (data.success) {
          setProfiles(prev => prev.map(p => p.id === profileId ? data.profile : p));
          setEndorsedSkillKeys(prev => [...prev, key]);
        }
      }
    } catch (err) {
      console.error('Error recording skill endorsement:', err);
    }
  };

  // Auto-fill profile form if email matches an existing profile (UX upgrade)
  useEffect(() => {
    const email = profileForm.email.toLowerCase().trim();
    if (email) {
      const existing = profiles.find(p => p.email.toLowerCase() === email);
      if (existing) {
        setProfileForm(prev => {
          // If the user has already typed in other fields, don't overwrite them
          return {
            ...prev,
            name: prev.name || existing.name,
            rollNo: prev.rollNo || existing.rollNo,
            phone: prev.phone || existing.phone,
            year: existing.year,
            department: existing.department,
            skillsInput: prev.skillsInput || existing.skills.join(', '),
            bio: prev.bio || existing.bio,
            github: prev.github || existing.github,
            linkedin: prev.linkedin || existing.linkedin,
            isAvailable: existing.isAvailable,
            lookingFor: existing.lookingFor || []
          };
        });
      }
    }
  }, [profileForm.email, profiles]);

  const fetchWithTimeout = async (resource: string, options: RequestInit = {}) => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(resource, { ...options, signal: controller.signal });
      return response;
    } finally {
      window.clearTimeout(timeoutId);
    }
  };

  // Smart Matchmaker weighted scoring algorithm
  const runSmartMatch = () => {
    setHasSearchedMatch(true);

    if (!matchQuery && matchDept === 'All' && matchRole === 'All' && matchLookingFor === 'All') {
      setMatchingResults([]);
      return;
    }

    const queryTokens = matchQuery.toLowerCase().split(/[\s,]+/).filter(t => t.length > 1);

    const scored = profiles.map(profile => {
      let score = 0;
      const reasons: string[] = [];

      // 1. Skill Match (50% weight) -> up to 50 points
      let skillMatchPoints = 0;
      if (queryTokens.length > 0) {
        const matchingSkills = profile.skills.filter(skill =>
          queryTokens.some(token => skill.toLowerCase().includes(token) || token.includes(skill.toLowerCase()))
        );
        if (matchingSkills.length > 0) {
          const ratio = Math.min(matchingSkills.length / queryTokens.length, 1.0);
          skillMatchPoints = ratio * 50;
          reasons.push(`Expertise in: ${matchingSkills.join(', ')}`);
        }
      } else if (matchRole !== 'All') {
        const roleTokens = matchRole.toLowerCase().split(' ');
        const matchingSkills = profile.skills.filter(skill =>
          roleTokens.some(token => skill.toLowerCase().includes(token) && token.length > 3)
        );
        if (matchingSkills.length > 0) {
          skillMatchPoints = 40;
          reasons.push(`Skills align with ${matchRole}`);
        }
      }
      score += skillMatchPoints;

      // 2. Bio Match (20% weight) -> up to 20 points
      let bioPoints = 0;
      if (queryTokens.length > 0 && profile.bio) {
        const bioText = profile.bio.toLowerCase();
        const matchedBioTokens = queryTokens.filter(token => bioText.includes(token));
        if (matchedBioTokens.length > 0) {
          bioPoints = Math.min((matchedBioTokens.length / queryTokens.length) * 20, 20);
          reasons.push(`Interests align with your project goals`);
        }
      }
      score += bioPoints;

      // 3. Department Match (15% weight) -> up to 15 points
      let deptPoints = 0;
      if (matchDept !== 'All') {
        if (profile.department === matchDept) {
          deptPoints = 15;
          reasons.push(`Member of ${matchDept} Department`);
        }
      } else {
        deptPoints = 10;
      }
      score += deptPoints;

      // 4. Availability Match (15% weight) -> up to 15 points
      let availabilityPoints = 0;
      if (profile.isAvailable) {
        availabilityPoints = 15;
        reasons.push(`Available for projects`);
      } else {
        reasons.push(`Busy (higher match if available)`);
      }
      score += availabilityPoints;

      // 5. Looking For Synergy Match (Extra Boost -> up to 15 points)
      let synergyPoints = 0;
      if (matchLookingFor !== 'All' && profile.lookingFor) {
        const matchesLooking = profile.lookingFor.some(lf =>
          lf.toLowerCase().includes(matchLookingFor.toLowerCase()) ||
          matchLookingFor.toLowerCase().includes(lf.toLowerCase())
        );
        if (matchesLooking) {
          synergyPoints = 15;
          reasons.push(`Synergy: Seeking same collaboration (${matchLookingFor})`);
        }
      } else if (profile.lookingFor && profile.lookingFor.length > 0 && matchQuery) {
        const matchesLooking = profile.lookingFor.some(lf =>
          queryTokens.some(token => lf.toLowerCase().includes(token))
        );
        if (matchesLooking) {
          synergyPoints = 10;
          reasons.push(`Synergy: Seeking collaboration in your field`);
        }
      }
      score += synergyPoints;

      // Normalize final score to max 100
      const finalScore = Math.min(Math.round(score), 100);

      return {
        profile,
        score: finalScore,
        reasons: reasons.filter(r => !r.includes('Busy') && !r.includes('higher match')) // Keep positive reasons
      };
    })
    .filter(res => res.score > 10)
    .sort((a, b) => b.score - a.score);

    setMatchingResults(scored);
  };

  // Recalculate smart matches in real-time
  useEffect(() => {
    runSmartMatch();
  }, [matchQuery, matchDept, matchRole, matchLookingFor, profiles]);

  // Handle profile form submit
  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormSubmitting(true);
    setFormError(null);
    setFormSuccess(null);

    // Validate email
    const email = profileForm.email.toLowerCase().trim();
    const MVSREC_EMAIL_REGEX = /^2451\d{2}\d{3}\d{3}@mvsrec\.edu\.in$/;
    if (!MVSREC_EMAIL_REGEX.test(email)) {
      setFormError('Please use your official MVSREC college email (e.g., 245122733001@mvsrec.edu.in)!');
      setFormSubmitting(false);
      return;
    }

    // Parse skills
    const skills = profileForm.skillsInput
      .split(',')
      .map(s => s.trim())
      .filter(s => s.length > 0);

    const payload = {
      name: profileForm.name,
      rollNo: profileForm.rollNo,
      email: email,
      phone: profileForm.phone,
      year: profileForm.year,
      department: profileForm.department,
      skills,
      bio: profileForm.bio,
      github: profileForm.github,
      linkedin: profileForm.linkedin,
      isAvailable: profileForm.isAvailable,
      lookingFor: profileForm.lookingFor
    };

    try {
      const response = await fetch(`${API_BASE_URL}/api/connect/profiles`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json() as { success: boolean; message: string; profile?: StudentProfile };

      if (response.ok && data.success) {
        setFormSuccess('Your profile was saved successfully!');
        if (data.profile) {
          setProfiles(prev => {
            const index = prev.findIndex(p => p.email === email);
            if (index >= 0) {
              const updated = [...prev];
              updated[index] = data.profile!;
              return updated;
            }
            return [...prev, data.profile!];
          });
        }
        setTimeout(() => {
          setShowProfileModal(false);
          setFormSuccess(null);
        }, 1500);
      } else {
        setFormError(data.message || 'Failed to save profile.');
      }
    } catch (err) {
      console.error(err);
      setFormError('Network error. Failed to save profile.');
    } finally {
      setFormSubmitting(false);
    }
  };

  // Handle listing form submit
  const handleListingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormSubmitting(true);
    setFormError(null);
    setFormSuccess(null);

    // Validate email
    const email = listingForm.creatorEmail.toLowerCase().trim();
    const MVSREC_EMAIL_REGEX = /^2451\d{2}\d{3}\d{3}@mvsrec\.edu\.in$/;
    if (!MVSREC_EMAIL_REGEX.test(email)) {
      setFormError('Please use your official MVSREC college email (e.g., 245122733001@mvsrec.edu.in)!');
      setFormSubmitting(false);
      return;
    }

    // Parse skills
    const skills = listingForm.skillsInput
      .split(',')
      .map(s => s.trim())
      .filter(s => s.length > 0);

    const payload = {
      creatorEmail: email,
      creatorName: listingForm.creatorName,
      title: listingForm.title,
      description: listingForm.description,
      projectType: listingForm.projectType,
      roleNeeded: listingForm.roleNeeded,
      skillsRequired: skills,
      contactInfo: listingForm.contactInfo
    };

    try {
      const response = await fetch(`${API_BASE_URL}/api/connect/listings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json() as { success: boolean; message: string; listing?: TeammateListing };

      if (response.ok && data.success) {
        setFormSuccess('Teammate listing posted successfully!');
        if (data.listing) {
          setListings(prev => [data.listing!, ...prev]);
        }
        setTimeout(() => {
          setShowListingModal(false);
          setListingForm({
            creatorEmail: '',
            creatorName: '',
            title: '',
            description: '',
            projectType: 'Hackathon',
            roleNeeded: 'Fullstack Developer',
            skillsInput: '',
            contactInfo: ''
          });
          setFormSuccess(null);
        }, 1500);
      } else {
        setFormError(data.message || 'Failed to post teammate request.');
      }
    } catch (err) {
      console.error(err);
      setFormError('Network error. Failed to post teammate request.');
    } finally {
      setFormSubmitting(false);
    }
  };

  // Filter listings based on controls
  const filteredListings = listings.filter(item => {
    const matchesSearch = searchQuery === '' || 
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.skillsRequired.some(s => s.toLowerCase().includes(searchQuery.toLowerCase())) ||
      item.creatorName.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesType = selectedProjectType === 'All' || item.projectType === selectedProjectType;
    const matchesRole = selectedRole === 'All' || item.roleNeeded === selectedRole;

    return matchesSearch && matchesType && matchesRole;
  });

  // Filter profiles based on controls
  const filteredProfiles = profiles.filter(item => {
    const matchesSearch = searchQuery === '' ||
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.skills.some(s => s.toLowerCase().includes(searchQuery.toLowerCase())) ||
      item.bio.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesDept = selectedDept === 'All' || item.department === selectedDept;
    const matchesYear = selectedYear === 'All' || item.year === selectedYear;

    return matchesSearch && matchesDept && matchesYear;
  });

  return (
    <div className="connect-page-container min-h-screen text-brand-text bg-brand-bg pt-32 pb-20 px-4 md:px-8 font-space">
      
      {/* HEADER SECTION */}
      <div className="max-w-7xl mx-auto text-center mb-16">
        <h1 className="text-4xl md:text-6xl font-bold bg-gradient-to-r from-brand-orange via-brand-gold to-brand-orange bg-clip-text text-transparent mb-4 tracking-tight" data-aos="fade-up">
          NOVA Connect
        </h1>
        <div className="w-24 h-1 bg-brand-orange mx-auto mb-6 rounded-full animate-pulse" data-aos="fade-up" data-aos-delay="100"></div>
        <p className="text-brand-muted text-lg md:text-xl max-w-2xl mx-auto font-light" data-aos="fade-up" data-aos-delay="200">
          The classmate finder and teammate matchmaker for the student community of <span className="text-brand-orange font-medium">MVSR Engineering College</span>.
        </p>

        {/* Floating action buttons */}
        <div className="mt-8 flex flex-wrap justify-center gap-4" data-aos="fade-up" data-aos-delay="300">
          <button 
            onClick={() => setShowProfileModal(true)} 
            className="flex items-center gap-2 px-6 py-3 bg-brand-orange/10 hover:bg-brand-orange/20 border border-brand-orange/30 hover:border-brand-orange/60 rounded-xl transition duration-300 backdrop-blur-md shadow-lg shadow-brand-orange/5 cursor-pointer font-medium text-brand-orange"
          >
            <i className="fas fa-user-plus text-brand-orange"></i>
            Create / Edit Profile
          </button>
          <button 
            onClick={() => setShowListingModal(true)} 
            className="flex items-center gap-2 px-6 py-3 bg-brand-gold/10 hover:bg-brand-gold/20 border border-brand-gold/30 hover:border-brand-gold/60 rounded-xl transition duration-300 backdrop-blur-md shadow-lg shadow-brand-gold/5 cursor-pointer font-medium text-brand-gold"
          >
            <i className="fas fa-bullhorn text-brand-gold"></i>
            Post Teammate Request
          </button>
        </div>
      </div>

      {/* FILTER & TAB CONTROL BAR */}
      <div className="max-w-7xl mx-auto mb-12">
        {/* Navigation Tabs */}
        <div className="flex border border-white/10 mb-8 max-w-2xl mx-auto p-1 bg-brand-surface rounded-xl">
          <button
            onClick={() => { setActiveTab('listings'); setSearchQuery(''); }}
            className={`flex-1 py-3 text-center rounded-lg transition duration-300 font-medium cursor-pointer text-xs sm:text-sm ${activeTab === 'listings' ? 'bg-brand-orange text-black font-semibold shadow-lg shadow-brand-orange/15' : 'text-brand-muted hover:text-brand-text'}`}
          >
            <i className="fas fa-search-dollar mr-2"></i> Teammate Finder
          </button>
          <button
            onClick={() => { setActiveTab('profiles'); setSearchQuery(''); }}
            className={`flex-1 py-3 text-center rounded-lg transition duration-300 font-medium cursor-pointer text-xs sm:text-sm ${activeTab === 'profiles' ? 'bg-brand-orange text-black font-semibold shadow-lg shadow-brand-orange/15' : 'text-brand-muted hover:text-brand-text'}`}
          >
            <i className="fas fa-user-friends mr-2"></i> Student Directory
          </button>
          <button
            onClick={() => { setActiveTab('analytics'); setSearchQuery(''); }}
            className={`flex-1 py-3 text-center rounded-lg transition duration-300 font-medium cursor-pointer text-xs sm:text-sm ${activeTab === 'analytics' ? 'bg-brand-orange text-black font-semibold shadow-lg shadow-brand-orange/15' : 'text-brand-muted hover:text-brand-text'}`}
          >
            <i className="fas fa-chart-pie mr-2"></i> Smart Match & Stats
          </button>
        </div>

        {/* Search and Filtering Options */}
        {activeTab !== 'analytics' && (
          <div className="bg-brand-surface border border-white/10 rounded-2xl p-6 shadow-2xl">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center font-space">
            
            {/* Search Input */}
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={activeTab === 'listings' ? "Search listings, skills, creators..." : "Search students by name, skills, bios..."}
                className="w-full pl-10 pr-4 py-3 bg-brand-bg border border-white/10 rounded-xl focus:border-brand-orange focus:ring-1 focus:ring-brand-orange/50 outline-none text-brand-text transition duration-300 text-sm"
              />
              <i className="fas fa-search absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-muted text-sm"></i>
            </div>

            {/* Dynamic filters based on Active Tab */}
            {activeTab === 'listings' ? (
              <>
                {/* Project Type Filter */}
                <div>
                  <select
                    value={selectedProjectType}
                    onChange={(e) => setSelectedProjectType(e.target.value)}
                    className="w-full px-4 py-3 bg-brand-bg border border-white/10 rounded-xl focus:border-brand-orange focus:ring-1 focus:ring-brand-orange/50 outline-none text-brand-text transition duration-300 text-sm appearance-none cursor-pointer"
                  >
                    <option value="All">All Project Types</option>
                    <option value="Hackathon">Hackathons (e.g. Novathon)</option>
                    <option value="Open Source">Open Source Projects</option>
                    <option value="Course Project">College Course Projects</option>
                    <option value="Other">Other Initiatives</option>
                  </select>
                </div>

                {/* Role Needed Filter */}
                <div>
                  <select
                    value={selectedRole}
                    onChange={(e) => setSelectedRole(e.target.value)}
                    className="w-full px-4 py-3 bg-brand-bg border border-white/10 rounded-xl focus:border-brand-orange focus:ring-1 focus:ring-brand-orange/50 outline-none text-brand-text transition duration-300 text-sm appearance-none cursor-pointer"
                  >
                    <option value="All">All Roles Needed</option>
                    <option value="Frontend Developer">Frontend Developer</option>
                    <option value="Backend Developer">Backend Developer</option>
                    <option value="Fullstack Developer">Fullstack Developer</option>
                    <option value="AI / ML Developer">AI / ML Developer</option>
                    <option value="UI/UX Designer">UI/UX Designer</option>
                    <option value="Mobile App Developer">Mobile App Developer</option>
                    <option value="Hardware / IoT Specialist">Hardware / IoT Specialist</option>
                  </select>
                </div>
              </>
            ) : (
              <>
                {/* Department Filter */}
                <div>
                  <select
                    value={selectedDept}
                    onChange={(e) => setSelectedDept(e.target.value)}
                    className="w-full px-4 py-3 bg-brand-bg border border-white/10 rounded-xl focus:border-brand-orange focus:ring-1 focus:ring-brand-orange/50 outline-none text-brand-text transition duration-300 text-sm appearance-none cursor-pointer"
                  >
                    <option value="All">All Departments</option>
                    <option value="CSE">Computer Science (CSE)</option>
                    <option value="IT">Information Technology (IT)</option>
                    <option value="ECE">Electronics & Comm (ECE)</option>
                    <option value="EEE">Electrical & Electronics (EEE)</option>
                    <option value="MECH">Mechanical Eng (MECH)</option>
                    <option value="CIVIL">Civil Eng (CIVIL)</option>
                  </select>
                </div>

                {/* Year Filter */}
                <div>
                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(e.target.value)}
                    className="w-full px-4 py-3 bg-brand-bg border border-white/10 rounded-xl focus:border-brand-orange focus:ring-1 focus:ring-brand-orange/50 outline-none text-brand-text transition duration-300 text-sm appearance-none cursor-pointer"
                  >
                    <option value="All">All Years</option>
                    <option value="1">1st Year</option>
                    <option value="2">2nd Year</option>
                    <option value="3">3rd Year</option>
                    <option value="4">4th Year</option>
                  </select>
                </div>
              </>
            )}
          </div>
        </div>
        )}
      </div>

      {/* CORE CONTENT LAYOUT */}
      <div className="max-w-7xl mx-auto">
        {loading ? (
          <div className="text-center py-20">
            <div className="animate-spin inline-block w-8 h-8 border-4 border-brand-orange border-t-transparent rounded-full mb-4"></div>
            <p className="text-brand-muted">Loading Connect hub...</p>
          </div>
        ) : errorMsg ? (
          <div className="bg-red-500/10 border border-red-500/20 text-red-200 px-6 py-6 rounded-xl text-center max-w-lg mx-auto">
            <i className="fas fa-exclamation-triangle text-2xl mb-3 text-red-400 block"></i>
            <p className="mb-4">{errorMsg}</p>
            <p className="text-sm text-red-200/70 mb-4">Trying: <code className="bg-black/15 px-2 py-1 rounded">{API_BASE_URL}/api/connect/profiles</code></p>
            <button
              onClick={fetchData}
              className="px-5 py-3 bg-red-500 text-white rounded-xl hover:bg-red-400 transition duration-300"
            >
              Retry Connect
            </button>
          </div>
        ) : (
          <>
            {/* =========================================
                TAB 1: TEAMMATE FINDER LISTINGS
                ========================================= */}
            {activeTab === 'listings' && (
              <>
                {filteredListings.length === 0 ? (
                  <div className="text-center py-16 bg-brand-surface border border-white/10 rounded-2xl">
                    <i className="fas fa-folder-open text-4xl text-brand-muted mb-3"></i>
                    <h3 className="text-xl font-semibold mb-1 text-brand-text">No listings found</h3>
                    <p className="text-brand-muted text-sm">Be the first to post a teammate request!</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {filteredListings.map((item) => (
                      <div 
                        key={item.id} 
                        className="bg-brand-surface border border-white/10 hover:border-brand-orange/30 rounded-2xl p-6 transition duration-300 hover:shadow-xl hover:shadow-brand-orange/5 group flex flex-col justify-between"
                        data-aos="fade-up"
                      >
                        <div>
                          {/* Card Top Details */}
                          <div className="flex justify-between items-start mb-4">
                            <span className="px-3 py-1 bg-brand-orange/10 border border-brand-orange/20 text-brand-orange rounded-full text-xs font-semibold">
                              {item.projectType}
                            </span>
                            <span className="text-xs text-brand-muted">
                              {new Date(item.createdAt).toLocaleDateString(undefined, {month: 'short', day: 'numeric', year: 'numeric'})}
                            </span>
                          </div>

                          {/* Listing Title */}
                          <h3 className="text-xl font-bold mb-2 group-hover:text-brand-orange transition duration-300">
                            {item.title}
                          </h3>

                          {/* Project Details */}
                          <p className="text-brand-muted text-sm mb-4 line-clamp-3 leading-relaxed font-light">
                            {item.description}
                          </p>

                          {/* Role and skills required */}
                          <div className="mb-4">
                            <span className="text-xs text-brand-muted block mb-1">Role Needed:</span>
                            <span className="text-brand-orange font-semibold text-sm">
                              {item.roleNeeded}
                            </span>
                          </div>

                          <div className="mb-6">
                            <span className="text-xs text-brand-muted block mb-1.5">Required Skills:</span>
                            <div className="flex flex-wrap gap-1.5">
                              {item.skillsRequired.map((skill, index) => (
                                <span key={index} className="px-2.5 py-0.5 bg-brand-bg text-brand-muted rounded-md text-xs font-medium border border-white/10">
                                  {skill}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* Card Footer Actions */}
                        <div className="flex flex-wrap items-center justify-between pt-4 border-t border-white/10 gap-3">
                          <div className="text-xs text-brand-muted">
                            Posted by: <span className="text-brand-text font-medium">{item.creatorName}</span>
                          </div>
                          
                          <div className="flex items-center gap-3">
                            {/* Interest button */}
                            <button
                              onClick={() => handleInterestClick(item.id)}
                              disabled={interestedIds.includes(item.id)}
                              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium border transition duration-300 cursor-pointer ${interestedIds.includes(item.id) ? 'bg-brand-gold/15 border-brand-gold/30 text-brand-gold' : 'bg-brand-bg hover:bg-brand-surface border-white/10 text-brand-muted hover:text-brand-text'}`}
                            >
                              <i className={`fas fa-thumbs-up ${interestedIds.includes(item.id) ? 'text-brand-gold' : 'text-brand-muted'}`}></i>
                              {interestedIds.includes(item.id) ? 'Interested Recorded' : `Interested (${item.interests || 0})`}
                            </button>

                            {/* Contact button */}
                            <a
                              href={`mailto:${item.creatorEmail}?subject=NOVA Connect: Interested in ${item.title}`}
                              className="px-3.5 py-1.5 bg-brand-orange hover:bg-brand-orange/90 rounded-lg text-xs font-semibold text-black shadow-md shadow-brand-orange/10 transition duration-300 flex items-center gap-1.5"
                            >
                              <i className="fas fa-paper-plane"></i> Contact
                            </a>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {/* =========================================
                TAB 2: STUDENT PEER DIRECTORY
                ========================================= */}
            {activeTab === 'profiles' && (
              <>
                {filteredProfiles.length === 0 ? (
                  <div className="text-center py-16 bg-brand-surface border border-white/10 rounded-2xl">
                    <i className="fas fa-user-slash text-4xl text-brand-muted mb-3"></i>
                    <h3 className="text-xl font-semibold mb-1 text-brand-text">No profiles match search</h3>
                    <p className="text-brand-muted text-sm">Try using different search keywords or filter terms.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 font-space">
                    {filteredProfiles.map((item) => (
                      <div 
                        key={item.id} 
                        className="bg-brand-surface border border-white/10 hover:border-brand-orange/30 rounded-2xl p-6 transition duration-300 hover:shadow-xl hover:shadow-brand-orange/5 group flex flex-col justify-between"
                        data-aos="fade-up"
                      >
                        <div>
                          {/* Profile Header Details */}
                          <div className="flex justify-between items-start mb-4">
                            <div>
                              <h3 className="text-lg font-bold group-hover:text-brand-orange transition duration-300 flex items-center flex-wrap gap-2">
                                {item.name}
                                {item.vibes && item.vibes > 0 ? (
                                  <span className="flex items-center gap-0.5 px-1.5 py-0.5 bg-brand-orange/10 border border-brand-orange/20 text-brand-orange rounded text-3xs font-semibold" title={`${item.vibes} vibe checks`}>
                                    <i className="fas fa-sparkles text-brand-orange text-3xs animate-pulse"></i> {item.vibes}
                                  </span>
                                ) : null}
                              </h3>
                              <p className="text-xs text-brand-muted mt-0.5">
                                {item.year == '1' ? '1st' : item.year == '2' ? '2nd' : item.year == '3' ? '3rd' : '4th'} Year · {item.department} Dept
                              </p>
                            </div>
                            
                            {/* Availability Glow Indicator */}
                            {item.isAvailable ? (
                              <span className="flex items-center gap-1.5 px-2.5 py-0.5 bg-brand-gold/10 border border-brand-gold/20 text-brand-gold rounded-full text-2xs font-semibold uppercase tracking-wider">
                                <span className="w-1.5 h-1.5 bg-brand-gold rounded-full animate-ping"></span>
                                Available
                              </span>
                            ) : (
                              <span className="px-2.5 py-0.5 bg-brand-bg border border-white/5 text-brand-muted rounded-full text-2xs font-medium uppercase">
                                Busy
                              </span>
                            )}
                          </div>

                          {/* Student Bio */}
                          <p className="text-brand-muted text-xs mb-4 line-clamp-3 leading-relaxed font-light italic">
                            "{item.bio || 'No bio provided.'}"
                          </p>

                          {/* Looking For Collaboration Tags */}
                          {item.lookingFor && item.lookingFor.length > 0 && (
                            <div className="mb-4">
                              <span className="text-3xs text-brand-muted uppercase tracking-wider block mb-1.5">Looking For:</span>
                              <div className="flex flex-wrap gap-1">
                                {item.lookingFor.map((lf, idx) => (
                                  <span key={idx} className="px-2 py-0.5 bg-brand-orange/10 border border-brand-orange/20 text-brand-orange rounded-md text-3xs font-semibold flex items-center gap-1">
                                    <span className="w-1 h-1 bg-brand-orange rounded-full"></span>
                                    {lf}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Skills Tags */}
                          <div className="mb-6">
                            <span className="text-3xs text-brand-muted uppercase tracking-wider block mb-1.5">Expertise & Endorsements:</span>
                            <div className="flex flex-wrap gap-1.5">
                              {item.skills.map((skill, index) => {
                                const count = item.skillsEndorsements?.[skill] || 0;
                                const hasEndorsed = endorsedSkillKeys.includes(`${item.id}_${skill}`);
                                return (
                                  <button
                                    key={index}
                                    disabled={hasEndorsed}
                                    onClick={() => handleEndorseClick(item.id, skill)}
                                    className={`px-2 py-0.5 border rounded-md text-2xs font-medium transition duration-200 flex items-center gap-1.5 cursor-pointer disabled:cursor-default ${
                                      hasEndorsed
                                        ? 'bg-brand-orange/20 text-brand-orange border-brand-orange/40'
                                        : 'bg-brand-bg text-brand-muted border border-white/10 hover:bg-brand-surface hover:border-brand-orange/30 hover:text-brand-orange'
                                    }`}
                                    title="Click to endorse this classmate's skill!"
                                  >
                                    {skill}
                                    {count > 0 ? (
                                      <span className="flex items-center gap-0.5 text-3xs px-1 bg-brand-orange/10 rounded text-brand-orange font-semibold">
                                        👍 {count}
                                      </span>
                                    ) : (
                                      <span className="opacity-0 group-hover:opacity-100 text-3xs text-brand-orange">👍</span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>

                        {/* Social Links, Vibe Checks, and Message Action */}
                        <div className="flex flex-wrap items-center justify-between pt-4 border-t border-white/10 mt-auto gap-3">
                          <div className="flex items-center gap-3">
                            {item.github && (
                              <a href={item.github} target="_blank" rel="noopener noreferrer" className="text-brand-muted hover:text-brand-text transition duration-200 text-sm">
                                <i className="fab fa-github"></i>
                              </a>
                            )}
                            {item.linkedin && (
                              <a href={item.linkedin} target="_blank" rel="noopener noreferrer" className="text-brand-muted hover:text-brand-text transition duration-200 text-sm">
                                <i className="fab fa-linkedin-in"></i>
                              </a>
                            )}
                          </div>
                          
                          <div className="flex items-center gap-2">
                            {/* Vibe check heart recommendation button */}
                            <button
                              onClick={() => handleVibeClick(item.id)}
                              disabled={vibeCheckedIds.includes(item.id)}
                              className={`px-2.5 py-1.5 rounded-lg text-2xs font-semibold transition duration-300 flex items-center gap-1 cursor-pointer disabled:cursor-default ${
                                vibeCheckedIds.includes(item.id)
                                  ? 'bg-brand-gold/20 border border-brand-gold/40 text-brand-gold'
                                  : 'bg-brand-bg hover:bg-brand-surface text-brand-muted border border-white/10 hover:text-brand-text hover:border-brand-gold/30'
                              }`}
                              title="Send vibe recommendation checks to this classmate!"
                            >
                              <i className="fas fa-sparkles text-brand-gold animate-pulse"></i>
                              {vibeCheckedIds.includes(item.id) ? 'Vibed!' : 'Vibe Check'}
                            </button>

                            <a
                              href={`mailto:${item.email}?subject=NOVA Connect: Hello from a fellow classmate`}
                              className="px-2.5 py-1.5 bg-brand-orange hover:bg-brand-orange/90 text-black rounded-lg text-2xs font-semibold transition duration-300 flex items-center gap-1"
                            >
                              <i className="fas fa-envelope"></i> Message
                            </a>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {/* =========================================
                TAB 3: SMART MATCHMAKER & COMMUNITY STATS
                ========================================= */}
            {activeTab === 'analytics' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start" data-aos="fade-up">
                
                {/* LEFT COLUMN: SMART MATCHMAKER (7/12 width) */}
                <div className="lg:col-span-7 space-y-6">
                  <div className="bg-brand-surface border border-white/10 rounded-2xl p-6 shadow-2xl">
                    <h3 className="text-xl font-bold mb-2 flex items-center gap-2">
                      <i className="fas fa-magic text-brand-orange"></i> Smart Teammate Matchmaker
                    </h3>
                    <p className="text-brand-muted text-xs font-light mb-6">
                      Find classmates based on skill matching, bio analysis, department, availability, and collaboration goals.
                    </p>

                    <div className="space-y-4 font-space">
                      {/* Search Query */}
                      <div>
                        <label className="block text-3xs font-semibold text-brand-muted uppercase tracking-wider mb-1.5">Project Needs / Keywords</label>
                        <input
                          type="text"
                          value={matchQuery}
                          onChange={(e) => setMatchQuery(e.target.value)}
                          placeholder="e.g. Need frontend developer with React experience..."
                          className="w-full px-4 py-2.5 bg-brand-bg border border-white/10 rounded-xl text-brand-text outline-none focus:border-brand-orange focus:ring-1 focus:ring-brand-orange/50 transition duration-200 text-xs"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {/* Dept Filter */}
                        <div>
                          <label className="block text-3xs font-semibold text-brand-muted uppercase tracking-wider mb-1.5">Department</label>
                          <select
                            value={matchDept}
                            onChange={(e) => setMatchDept(e.target.value)}
                            className="w-full px-3 py-2.5 bg-brand-bg border border-white/10 rounded-xl text-brand-text outline-none focus:border-brand-orange transition duration-200 text-xs cursor-pointer appearance-none"
                          >
                            <option value="All">Any Dept</option>
                            <option value="CSE">CSE</option>
                            <option value="IT">IT</option>
                            <option value="ECE">ECE</option>
                            <option value="EEE">EEE</option>
                            <option value="MECH">MECH</option>
                            <option value="CIVIL">CIVIL</option>
                          </select>
                        </div>

                        {/* Role Filter */}
                        <div>
                          <label className="block text-3xs font-semibold text-brand-muted uppercase tracking-wider mb-1.5">Desired Role</label>
                          <select
                            value={matchRole}
                            onChange={(e) => setMatchRole(e.target.value)}
                            className="w-full px-3 py-2.5 bg-brand-bg border border-white/10 rounded-xl text-brand-text outline-none focus:border-brand-orange transition duration-200 text-xs cursor-pointer appearance-none"
                          >
                            <option value="All">Any Role</option>
                            <option value="Frontend Developer">Frontend Developer</option>
                            <option value="Backend Developer">Backend Developer</option>
                            <option value="Fullstack Developer">Fullstack Developer</option>
                            <option value="AI / ML Developer">AI / ML Developer</option>
                            <option value="UI/UX Designer">UI/UX Designer</option>
                            <option value="Mobile App Developer">Mobile App Dev</option>
                            <option value="Hardware / IoT Specialist">Hardware / IoT</option>
                          </select>
                        </div>

                        {/* Looking For Filter */}
                        <div>
                          <label className="block text-3xs font-semibold text-brand-muted uppercase tracking-wider mb-1.5">Seeking Synergy</label>
                          <select
                            value={matchLookingFor}
                            onChange={(e) => setMatchLookingFor(e.target.value)}
                            className="w-full px-3 py-2.5 bg-brand-bg border border-white/10 rounded-xl text-brand-text outline-none focus:border-brand-orange transition duration-200 text-xs cursor-pointer appearance-none"
                          >
                            <option value="All">Any Intent</option>
                            {LOOKING_FOR_OPTIONS.map(opt => (
                              <option key={opt} value={opt}>{opt}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  </div>
                  {/* Matching Results List */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-semibold text-brand-muted uppercase tracking-wider">
                      Matches found ({matchingResults.length})
                    </h4>

                    {matchingResults.length === 0 ? (
                      <div className="bg-brand-surface/50 border border-white/10 rounded-2xl p-8 text-center">
                        <i className="fas fa-users text-2xl text-brand-muted/30 mb-2"></i>
                        <p className="text-brand-muted text-xs">
                          {matchQuery || matchDept !== 'All' || matchRole !== 'All' || matchLookingFor !== 'All'
                            ? "No classmates found matching these filters. Try broadening your keywords."
                            : "Enter keywords (like 'React', 'Python', or 'design') or select a filter to find matching teammates!"}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {matchingResults.map(({ profile, score, reasons }) => (
                          <div 
                            key={profile.id}
                            className="bg-brand-surface border border-white/10 hover:border-brand-orange/30 rounded-2xl p-5 transition duration-300 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between"
                          >
                            <div className="space-y-2">
                              {/* Top Name and Match Score */}
                              <div className="flex items-center gap-3 flex-wrap">
                                <h4 className="text-base font-bold text-brand-text">{profile.name}</h4>
                                <span className="px-2 py-0.5 bg-brand-gold/10 border border-brand-gold/20 text-brand-gold rounded-md text-xs font-bold shadow-lg shadow-brand-gold/5">
                                  {score}% Match
                                </span>
                                {profile.isAvailable ? (
                                  <span className="flex items-center gap-1.5 px-2.5 py-0.5 bg-brand-gold/10 border border-brand-gold/20 text-brand-gold rounded-full text-2xs font-semibold uppercase tracking-wider">
                                    <span className="w-1.5 h-1.5 bg-brand-gold rounded-full animate-ping"></span>
                                    Available
                                  </span>
                                ) : (
                                  <span className="px-2.5 py-0.5 bg-brand-bg border border-white/5 text-brand-muted rounded-full text-2xs font-medium uppercase">
                                    Busy
                                  </span>
                                )}
                              </div>

                              <p className="text-xs text-brand-muted">
                                {profile.year == '1' ? '1st' : profile.year == '2' ? '2nd' : profile.year == '3' ? '3rd' : '4th'} Year · {profile.department} Department
                              </p>

                              {/* Reasons for Match */}
                              <div className="space-y-1 pt-1">
                                {reasons.map((reason: string, idx: number) => (
                                  <p key={idx} className="text-3xs text-brand-gold flex items-center gap-1 font-semibold">
                                    <i className="fas fa-check text-brand-gold text-3xs"></i> {reason}
                                  </p>
                                ))}
                              </div>
                            </div>

                            {/* Actions */}
                            <div className="flex sm:flex-col gap-2 w-full sm:w-auto">
                              <a
                                href={`mailto:${profile.email}?subject=NOVA Smart Match: Collaboration Request`}
                                className="flex-1 sm:flex-initial px-4 py-2 bg-brand-orange hover:bg-brand-orange/90 rounded-lg text-xs font-semibold text-black text-center shadow-md shadow-brand-orange/10 transition duration-300 flex items-center justify-center gap-1.5"
                              >
                                <i className="fas fa-paper-plane"></i> Connect
                              </a>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* RIGHT COLUMN: ANALYTICS & STATS (5/12 width) */}
                <div className="lg:col-span-5 space-y-6">
                  {/* Stats tiles */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-brand-surface border border-white/10 rounded-2xl p-4 shadow-xl text-center">
                      <span className="text-3xs font-bold text-brand-muted uppercase tracking-widest block mb-1">Available Peers</span>
                      <span className="text-2xl font-extrabold text-brand-gold">{profiles.filter(p => p.isAvailable).length}</span>
                    </div>
                    <div className="bg-brand-surface border border-white/10 rounded-2xl p-4 shadow-xl text-center">
                      <span className="text-3xs font-bold text-brand-muted uppercase tracking-widest block mb-1">Vibes Shared</span>
                      <span className="text-2xl font-extrabold text-brand-orange">+{profiles.reduce((sum, p) => sum + (p.vibes || 0), 0)}</span>
                    </div>
                  </div>
 
                  {/* Skill heatmap */}
                  <div className="bg-brand-surface border border-white/10 rounded-2xl p-6 shadow-2xl">
                    <h3 className="text-sm font-bold mb-4 uppercase tracking-wider text-brand-text flex items-center gap-2">
                      <i className="fas fa-chart-line text-brand-orange"></i> Top MVSR Tech Expertise
                    </h3>
                    <div className="space-y-3 font-space">
                      {(() => {
                        const skillCounts: { [key: string]: number } = {};
                        profiles.forEach(p => {
                          p.skills.forEach(skill => {
                            const norm = skill.trim();
                            if (norm) skillCounts[norm] = (skillCounts[norm] || 0) + 1;
                          });
                        });
                        const sorted = Object.entries(skillCounts)
                          .sort((a, b) => b[1] - a[1])
                          .slice(0, 5);
                        
                        return sorted.map(([skill, count]) => {
                          const pct = profiles.length > 0 ? Math.round((count / profiles.length) * 100) : 0;
                          return (
                            <div key={skill} className="space-y-1">
                              <div className="flex justify-between text-xs font-medium">
                                <span className="text-brand-text">{skill}</span>
                                <span className="text-brand-muted">{count} {count === 1 ? 'student' : 'students'} ({pct}%)</span>
                              </div>
                              <div className="w-full bg-brand-bg rounded-full h-1.5 border border-white/10">
                                <div
                                  className="bg-gradient-to-r from-brand-orange to-brand-gold h-1.5 rounded-full transition-all duration-500"
                                  style={{ width: `${pct}%` }}
                                ></div>
                              </div>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  </div>
 
                  {/* Department distribution */}
                  <div className="bg-brand-surface border border-white/10 rounded-2xl p-6 shadow-2xl">
                    <h3 className="text-sm font-bold mb-4 uppercase tracking-wider text-brand-text flex items-center gap-2">
                      <i className="fas fa-university text-brand-gold"></i> Profiles by Department
                    </h3>
                    <div className="space-y-3 font-space">
                      {['CSE', 'IT', 'ECE', 'EEE', 'MECH', 'CIVIL'].map(dept => {
                        const count = profiles.filter(p => p.department === dept).length;
                        const pct = profiles.length > 0 ? Math.round((count / profiles.length) * 100) : 0;
                        return (
                          <div key={dept} className="space-y-1">
                            <div className="flex justify-between text-xs font-medium">
                              <span className="text-brand-text">{dept}</span>
                              <span className="text-brand-muted">{count} ({pct}%)</span>
                            </div>
                            <div className="w-full bg-brand-bg rounded-full h-1.5 border border-white/10">
                              <div
                                className="bg-gradient-to-r from-brand-orange to-brand-gold h-1.5 rounded-full transition-all duration-500"
                                style={{ width: `${pct}%` }}
                              ></div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* =========================================
          MODAL 1: CREATE / EDIT PROFILE
          ========================================= */}
      {showProfileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn">
          <div className="relative w-full max-w-2xl bg-brand-surface border border-white/10 rounded-2xl shadow-2xl overflow-y-auto max-h-[90vh]">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/5">
              <h3 className="text-lg font-semibold flex items-center gap-2 text-brand-text">
                <i className="fas fa-user-edit text-brand-orange"></i> Setup Student Profile
              </h3>
              <button 
                onClick={() => setShowProfileModal(false)}
                className="text-brand-muted hover:text-brand-text transition duration-200 text-lg cursor-pointer"
              >
                <i className="fas fa-times"></i>
              </button>
            </div>

            {/* Form Content */}
            <form onSubmit={handleProfileSubmit} className="p-6 space-y-4 font-space">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Full name */}
                <div>
                  <label className="block text-xs font-semibold text-brand-muted mb-1.5">Full Name</label>
                  <input
                    type="text"
                    required
                    value={profileForm.name}
                    onChange={(e) => setProfileForm(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="E.g., Vishnu Sai"
                    className="w-full px-4 py-2.5 bg-brand-bg border border-white/10 rounded-xl text-brand-text outline-none focus:border-brand-orange focus:ring-1 focus:ring-brand-orange/50 transition duration-200 text-sm"
                  />
                </div>

                {/* Roll number */}
                <div>
                  <label className="block text-xs font-semibold text-brand-muted mb-1.5">Roll Number</label>
                  <input
                    type="text"
                    required
                    value={profileForm.rollNo}
                    onChange={(e) => setProfileForm(prev => ({ ...prev, rollNo: e.target.value }))}
                    placeholder="E.g., 245122737012"
                    className="w-full px-4 py-2.5 bg-brand-bg border border-white/10 rounded-xl text-brand-text outline-none focus:border-brand-orange focus:ring-1 focus:ring-brand-orange/50 transition duration-200 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Email */}
                <div>
                  <label className="block text-xs font-semibold text-brand-muted mb-1.5">Official MVSR Email</label>
                  <input
                    type="email"
                    required
                    value={profileForm.email}
                    onChange={(e) => setProfileForm(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="E.g., 245122737012@mvsrec.edu.in"
                    className="w-full px-4 py-2.5 bg-brand-bg border border-white/10 rounded-xl text-brand-text outline-none focus:border-brand-orange focus:ring-1 focus:ring-brand-orange/50 transition duration-200 text-sm"
                  />
                </div>

                {/* Phone */}
                <div>
                  <label className="block text-xs font-semibold text-brand-muted mb-1.5">Phone Number (Optional)</label>
                  <input
                    type="tel"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="E.g., 8008520760"
                    className="w-full px-4 py-2.5 bg-brand-bg border border-white/10 rounded-xl text-brand-text outline-none focus:border-brand-orange focus:ring-1 focus:ring-brand-orange/50 transition duration-200 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Year of study */}
                <div>
                  <label className="block text-xs font-semibold text-brand-muted mb-1.5">Year of Study</label>
                  <select
                    value={profileForm.year}
                    onChange={(e) => setProfileForm(prev => ({ ...prev, year: e.target.value }))}
                    className="w-full px-4 py-2.5 bg-brand-bg border border-white/10 rounded-xl text-brand-text outline-none focus:border-brand-orange transition duration-200 text-sm cursor-pointer appearance-none"
                  >
                    <option value="1">1st Year</option>
                    <option value="2">2nd Year</option>
                    <option value="3">3rd Year</option>
                    <option value="4">4th Year</option>
                  </select>
                </div>

                {/* Department */}
                <div>
                  <label className="block text-xs font-semibold text-brand-muted mb-1.5">Department</label>
                  <select
                    value={profileForm.department}
                    onChange={(e) => setProfileForm(prev => ({ ...prev, department: e.target.value }))}
                    className="w-full px-4 py-2.5 bg-brand-bg border border-white/10 rounded-xl text-brand-text outline-none focus:border-brand-orange transition duration-200 text-sm cursor-pointer appearance-none"
                  >
                    <option value="CSE">Computer Science (CSE)</option>
                    <option value="IT">Information Technology (IT)</option>
                    <option value="ECE">Electronics & Comm (ECE)</option>
                    <option value="EEE">Electrical & Electronics (EEE)</option>
                    <option value="MECH">Mechanical Eng (MECH)</option>
                    <option value="CIVIL">Civil Eng (CIVIL)</option>
                  </select>
                </div>
              </div>

              {/* Skills input */}
              <div>
                <label className="block text-xs font-semibold text-brand-muted mb-1.5">Tech Skills (Comma-separated)</label>
                <input
                  type="text"
                  required
                  value={profileForm.skillsInput}
                  onChange={(e) => setProfileForm(prev => ({ ...prev, skillsInput: e.target.value }))}
                  placeholder="E.g., React, Python, UI Design, Django"
                  className="w-full px-4 py-2.5 bg-brand-bg border border-white/10 rounded-xl text-brand-text outline-none focus:border-brand-orange focus:ring-1 focus:ring-brand-orange/50 transition duration-200 text-sm"
                />
              </div>

              {/* Bio description */}
              <div>
                <label className="block text-xs font-semibold text-brand-muted mb-1.5">Short Bio</label>
                <textarea
                  required
                  rows={3}
                  value={profileForm.bio}
                  onChange={(e) => setProfileForm(prev => ({ ...prev, bio: e.target.value }))}
                  placeholder="Describe your tech interests, experience, or what you'd love to build..."
                  className="w-full px-4 py-2.5 bg-brand-bg border border-white/10 rounded-xl text-brand-text outline-none focus:border-brand-orange focus:ring-1 focus:ring-brand-orange/50 transition duration-200 text-sm resize-none"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* GitHub link */}
                <div>
                  <label className="block text-xs font-semibold text-brand-muted mb-1.5">GitHub URL (Optional)</label>
                  <input
                    type="url"
                    value={profileForm.github}
                    onChange={(e) => setProfileForm(prev => ({ ...prev, github: e.target.value }))}
                    placeholder="https://github.com/username"
                    className="w-full px-4 py-2.5 bg-brand-bg border border-white/10 rounded-xl text-brand-text outline-none focus:border-brand-orange focus:ring-1 focus:ring-brand-orange/50 transition duration-200 text-sm"
                  />
                </div>

                {/* LinkedIn link */}
                <div>
                  <label className="block text-xs font-semibold text-brand-muted mb-1.5">LinkedIn URL (Optional)</label>
                  <input
                    type="url"
                    value={profileForm.linkedin}
                    onChange={(e) => setProfileForm(prev => ({ ...prev, linkedin: e.target.value }))}
                    placeholder="https://linkedin.com/in/username"
                    className="w-full px-4 py-2.5 bg-brand-bg border border-white/10 rounded-xl text-brand-text outline-none focus:border-brand-orange focus:ring-1 focus:ring-brand-orange/50 transition duration-200 text-sm"
                  />
                </div>
              </div>

              {/* Looking For Checklist */}
              <div>
                <label className="block text-xs font-semibold text-brand-muted mb-2">Looking For (Select all that apply)</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 bg-brand-bg p-4 border border-white/10 rounded-xl">
                  {LOOKING_FOR_OPTIONS.map((option) => {
                    const isChecked = profileForm.lookingFor.includes(option);
                    return (
                      <label key={option} className="flex items-center gap-2.5 text-xs text-brand-muted font-medium cursor-pointer hover:text-brand-text transition duration-150">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            setProfileForm(prev => {
                              const lookingFor = e.target.checked
                                ? [...prev.lookingFor, option]
                                : prev.lookingFor.filter(item => item !== option);
                              return { ...prev, lookingFor };
                            });
                          }}
                          className="w-4 h-4 rounded text-brand-orange focus:ring-brand-orange bg-brand-bg border-white/10 cursor-pointer"
                        />
                        {option}
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Available toggle */}
              <div className="flex items-center gap-3 pt-2">
                <input
                  type="checkbox"
                  id="isAvailable"
                  checked={profileForm.isAvailable}
                  onChange={(e) => setProfileForm(prev => ({ ...prev, isAvailable: e.target.checked }))}
                  className="w-4 h-4 rounded text-brand-orange focus:ring-brand-orange bg-brand-bg border-white/10 cursor-pointer"
                />
                <label htmlFor="isAvailable" className="text-xs text-brand-muted font-semibold cursor-pointer">
                  Show me as "Available for Projects" in Directory
                </label>
              </div>

              {/* Status messages */}
              {formError && (
                <div className="px-4 py-2.5 bg-red-500/10 border border-red-500/20 text-red-200 text-xs rounded-xl">
                  {formError}
                </div>
              )}
              {formSuccess && (
                <div className="px-4 py-2.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-200 text-xs rounded-xl">
                  {formSuccess}
                </div>
              )}

              {/* Submit Buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t border-white/5">
                <button
                  type="button"
                  onClick={() => setShowProfileModal(false)}
                  className="px-4 py-2 bg-brand-bg hover:bg-brand-surface text-brand-muted hover:text-brand-text text-xs font-semibold rounded-lg transition duration-200 border border-white/10 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formSubmitting}
                  className="px-4 py-2 bg-brand-orange hover:bg-brand-orange/90 text-black text-xs font-bold rounded-lg transition duration-200 shadow-md shadow-brand-orange/10 disabled:opacity-50 cursor-pointer"
                >
                  {formSubmitting ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================
          MODAL 2: POST TEAMMATE REQUEST
          ========================================= */}
      {showListingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn">
          <div className="relative w-full max-w-2xl bg-brand-surface border border-white/10 rounded-2xl shadow-2xl overflow-y-auto max-h-[90vh]">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/5">
              <h3 className="text-lg font-semibold flex items-center gap-2 text-brand-text">
                <i className="fas fa-bullhorn text-brand-gold"></i> Post Teammate Request
              </h3>
              <button 
                onClick={() => setShowListingModal(false)}
                className="text-brand-muted hover:text-brand-text transition duration-200 text-lg cursor-pointer"
              >
                <i className="fas fa-times"></i>
              </button>
            </div>

            {/* Form Content */}
            <form onSubmit={handleListingSubmit} className="p-6 space-y-4 font-space">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Full name */}
                <div>
                  <label className="block text-xs font-semibold text-brand-muted mb-1.5">Creator Name</label>
                  <input
                    type="text"
                    required
                    value={listingForm.creatorName}
                    onChange={(e) => setListingForm(prev => ({ ...prev, creatorName: e.target.value }))}
                    placeholder="E.g., Eshank Chakravarthy"
                    className="w-full px-4 py-2.5 bg-brand-bg border border-white/10 rounded-xl text-brand-text outline-none focus:border-brand-orange focus:ring-1 focus:ring-brand-orange/50 transition duration-200 text-sm"
                  />
                </div>

                {/* Email */}
                <div>
                  <label className="block text-xs font-semibold text-brand-muted mb-1.5">Official MVSR Email</label>
                  <input
                    type="email"
                    required
                    value={listingForm.creatorEmail}
                    onChange={(e) => setListingForm(prev => ({ ...prev, creatorEmail: e.target.value }))}
                    placeholder="E.g., 245122733001@mvsrec.edu.in"
                    className="w-full px-4 py-2.5 bg-brand-bg border border-white/10 rounded-xl text-brand-text outline-none focus:border-brand-orange focus:ring-1 focus:ring-brand-orange/50 transition duration-200 text-sm"
                  />
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="block text-xs font-semibold text-brand-muted mb-1.5">Listing Title</label>
                <input
                  type="text"
                  required
                  value={listingForm.title}
                  onChange={(e) => setListingForm(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="E.g., Looking for ML Dev for Novathon hackathon"
                  className="w-full px-4 py-2.5 bg-brand-bg border border-white/10 rounded-xl text-brand-text outline-none focus:border-brand-orange focus:ring-1 focus:ring-brand-orange/50 transition duration-200 text-sm"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-brand-muted mb-1.5">Project Description & Needs</label>
                <textarea
                  required
                  rows={4}
                  value={listingForm.description}
                  onChange={(e) => setListingForm(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Explain what the project is, what you have built so far, and exactly what kind of partner you're looking for..."
                  className="w-full px-4 py-2.5 bg-brand-bg border border-white/10 rounded-xl text-brand-text outline-none focus:border-brand-orange focus:ring-1 focus:ring-brand-orange/50 transition duration-200 text-sm resize-none"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Project Type */}
                <div>
                  <label className="block text-xs font-semibold text-brand-muted mb-1.5">Project Type</label>
                  <select
                    value={listingForm.projectType}
                    onChange={(e) => setListingForm(prev => ({ ...prev, projectType: e.target.value }))}
                    className="w-full px-4 py-2.5 bg-brand-bg border border-white/10 rounded-xl text-brand-text outline-none focus:border-brand-orange transition duration-200 text-sm cursor-pointer appearance-none"
                  >
                    <option value="Hackathon">Hackathon (e.g. Novathon)</option>
                    <option value="Open Source">Open Source Project</option>
                    <option value="Course Project">College Course Project</option>
                    <option value="Other">Other Project</option>
                  </select>
                </div>

                {/* Role needed */}
                <div>
                  <label className="block text-xs font-semibold text-brand-muted mb-1.5">Role Needed</label>
                  <select
                    value={listingForm.roleNeeded}
                    onChange={(e) => setListingForm(prev => ({ ...prev, roleNeeded: e.target.value }))}
                    className="w-full px-4 py-2.5 bg-brand-bg border border-white/10 rounded-xl text-brand-text outline-none focus:border-brand-orange transition duration-200 text-sm cursor-pointer appearance-none"
                  >
                    <option value="Frontend Developer">Frontend Developer</option>
                    <option value="Backend Developer">Backend Developer</option>
                    <option value="Fullstack Developer">Fullstack Developer</option>
                    <option value="AI / ML Developer">AI / ML Developer</option>
                    <option value="UI/UX Designer">UI/UX Designer</option>
                    <option value="Mobile App Developer">Mobile App Developer</option>
                    <option value="Hardware / IoT Specialist">Hardware / IoT Specialist</option>
                  </select>
                </div>
              </div>

              {/* Skills required */}
              <div>
                <label className="block text-xs font-semibold text-brand-muted mb-1.5">Skills Required (Comma-separated)</label>
                <input
                  type="text"
                  required
                  value={listingForm.skillsInput}
                  onChange={(e) => setListingForm(prev => ({ ...prev, skillsInput: e.target.value }))}
                  placeholder="E.g., PyTorch, Python, API Integration"
                  className="w-full px-4 py-2.5 bg-brand-bg border border-white/10 rounded-xl text-brand-text outline-none focus:border-brand-orange focus:ring-1 focus:ring-brand-orange/50 transition duration-200 text-sm"
                />
              </div>

              {/* Contact info */}
              <div>
                <label className="block text-xs font-semibold text-brand-muted mb-1.5">Contact Details (e.g., Phone/WhatsApp/Discord)</label>
                <input
                  type="text"
                  required
                  value={listingForm.contactInfo}
                  onChange={(e) => setListingForm(prev => ({ ...prev, contactInfo: e.target.value }))}
                  placeholder="E.g., WhatsApp: 9642200046"
                  className="w-full px-4 py-2.5 bg-brand-bg border border-white/10 rounded-xl text-brand-text outline-none focus:border-brand-orange focus:ring-1 focus:ring-brand-orange/50 transition duration-200 text-sm"
                />
              </div>

              {/* Status messages */}
              {formError && (
                <div className="px-4 py-2.5 bg-red-500/10 border border-red-500/20 text-red-200 text-xs rounded-xl">
                  {formError}
                </div>
              )}
              {formSuccess && (
                <div className="px-4 py-2.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-200 text-xs rounded-xl">
                  {formSuccess}
                </div>
              )}

              {/* Submit Buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t border-white/5">
                <button
                  type="button"
                  onClick={() => setShowListingModal(false)}
                  className="px-4 py-2 bg-brand-bg hover:bg-brand-surface text-brand-muted hover:text-brand-text text-xs font-semibold rounded-lg transition duration-200 border border-white/10 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formSubmitting}
                  className="px-4 py-2 bg-brand-orange hover:bg-brand-orange/90 text-black text-xs font-bold rounded-lg transition duration-200 shadow-md shadow-brand-orange/10 disabled:opacity-50 cursor-pointer"
                >
                  {formSubmitting ? 'Posting...' : 'Post Teammate Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default Connect;
