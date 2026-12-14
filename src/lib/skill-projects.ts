import { projects } from "@/data/projects";
import { skillGroups } from "@/data/skills";
import type { Project, Skill } from "@/types";

const SKILL_TECH_ALIASES: Record<string, readonly string[]> = {
  "esp32 / arduino": ["esp32", "arduino ide"],
  "git & github": ["github actions", "git", "github"],
};

function getCandidateTerms(skillName: string): string[] {
  const normalized = skillName.trim().toLowerCase();
  const aliases = SKILL_TECH_ALIASES[normalized];
  if (aliases) {
    return Array.from(new Set([normalized, ...aliases]));
  }
  return [normalized];
}

export function getProjectsForSkill(skillName: string): Project[] {
  const terms = getCandidateTerms(skillName);
  return projects.filter((project) =>
    project.technologies.some((tech) => terms.includes(tech.trim().toLowerCase()))
  );
}

export function doesProjectTechMatchSkill(
  techName: string,
  skillName: string
): boolean {
  const terms = getCandidateTerms(skillName);
  return terms.includes(techName.trim().toLowerCase());
}

export interface SkillWithProjects {
  skill: Skill;
  category: string;
  projects: Project[];
}

export function getAllSkillsWithProjects(): SkillWithProjects[] {
  const items: SkillWithProjects[] = [];
  for (const group of skillGroups) {
    for (const skill of group.skills) {
      items.push({
        skill,
        category: group.category,
        projects: getProjectsForSkill(skill.name),
      });
    }
  }
  return items;
}
