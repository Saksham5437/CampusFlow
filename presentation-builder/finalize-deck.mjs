import path from 'node:path';
import { pathToFileURL } from 'node:url';
const skillDir='C:/Users/Saksham/.codex/plugins/cache/openai-primary-runtime/presentations/26.1205.12249/skills/presentations';
const { finalizePresentation } = await import(pathToFileURL(path.join(skillDir,'container_tools/artifact_tool_utils.mjs')).href);
const result=await finalizePresentation({
  workspaceDir:'D:/CampusFlow',
  candidatePath:'D:/CampusFlow/presentation-output/CampusFlow_Project_Presentation_Clean.pptx',
  finalPath:'D:/CampusFlow/presentation-output/CampusFlow_Project_Presentation_Final.pptx',
  pythonExecutable:'C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1205-1369-0_26.1205.1369.0_x64__3k8sg7r9htsxt/dependencies/python/python.exe',
  integrityValidatorPath:path.join(skillDir,'container_tools/inspect_presentation_package_integrity.py'),
  layoutValidatorPath:path.join(skillDir,'container_tools/inspect_presentation_layout_geometry.py'),
  layoutArgs:['--expected-slide-size-emu','12192000,6858000','--validate-bullet-geometry','--cover-role','cover'],
  explicitTotalSlideCount:12,
  requiredNativeChartOwnerSlides:[5,7],
  fontPolicy:{basis:'design',families:['Arial']},
  verifyArtifactToolImport:true,
  receiptPath:'D:/CampusFlow/presentation-output/CampusFlow_Project_Presentation_Final.validation.json'
});
console.log(JSON.stringify(result));
