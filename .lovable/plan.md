

# Plan: Duplicate Lesson Feature

## Overview
Add a "Duplicate" button to lesson cards that creates a copy of a lesson including all enrolled students and uploaded materials. This eliminates the need to manually re-upload materials and re-assign students when creating similar lessons (e.g., same content on different days).

## User Flow
1. Teacher/Admin clicks "Duplicate" on a lesson card
2. A dialog opens pre-filled with the original lesson's details
3. User can modify: title, day of week, start/end time
4. User clicks "Duplicate Lesson"
5. System creates: new lesson record, copies all student assignments, copies all materials (files + links)

## Implementation

### 1. Add Duplicate Button to Lesson Cards

**Files to modify:**
- `src/components/lessons/LessonCard.tsx` - Add duplicate button for teachers
- `src/components/admin/AdminOwnLessons.tsx` - Add duplicate button for admin's own lessons
- `src/components/admin/AllLessonsView.tsx` - Add duplicate button for all lessons view

Each card will get a new "Copy" icon button next to Edit/Delete that triggers the duplicate flow.

### 2. Create DuplicateLessonDialog Component

**New file:** `src/components/lessons/DuplicateLessonDialog.tsx`

This dialog will:
- Accept the source lesson as a prop
- Show pre-filled form with original lesson details
- Allow user to modify day of week and time
- Have checkboxes for "Copy students" and "Copy materials" (both checked by default)
- Handle the duplication logic

### 3. Duplication Logic (in the dialog)

When user confirms duplication:

**Step 1 - Create new lesson:**
```typescript
const newLesson = {
  title: `${originalLesson.title} (Copy)`,
  description: originalLesson.description,
  day_of_week: selectedDay,
  start_time: selectedStartTime,
  end_time: selectedEndTime,
  session_name: generateUniqueSessionName(),
  language: originalLesson.language,
  is_recurring: originalLesson.is_recurring,
  is_active: true,
  teacher_id: currentUserId
};
```

**Step 2 - Copy student assignments (if checkbox selected):**
```typescript
// Fetch original assignments
const { data: originalAssignments } = await supabase
  .from('lesson_assignments')
  .select('student_id')
  .eq('lesson_id', sourceLesson.id);

// Insert new assignments
if (originalAssignments?.length) {
  await supabase
    .from('lesson_assignments')
    .insert(originalAssignments.map(a => ({
      lesson_id: newLessonId,
      student_id: a.student_id
    })));
}
```

**Step 3 - Copy materials (if checkbox selected):**
For each material in the original lesson:
- **For links:** Create new database record pointing to same URL
- **For files:** Copy the file in storage to new path, create new database record

```typescript
// Copy files in storage
for (const material of originalMaterials) {
  if (material.material_type === 'link') {
    // Just copy the database record with new lesson_id
    await supabase.from('lesson_materials').insert({
      lesson_id: newLessonId,
      file_name: material.file_name,
      file_path: '',
      file_type: 'link',
      material_type: 'link',
      link_url: material.link_url,
      uploaded_by: currentUserId
    });
  } else {
    // Download and re-upload file to new path
    const { data: fileData } = await supabase.storage
      .from('lesson_materials')
      .download(material.file_path);
    
    const newFilePath = `${newLessonId}/${crypto.randomUUID()}.${extension}`;
    
    await supabase.storage
      .from('lesson_materials')
      .upload(newFilePath, fileData);
    
    await supabase.from('lesson_materials').insert({
      lesson_id: newLessonId,
      file_name: material.file_name,
      file_path: newFilePath,
      file_type: material.file_type,
      file_size: material.file_size,
      uploaded_by: currentUserId,
      material_type: 'file'
    });
  }
}
```

### 4. Update LessonCard Component

Add to footer buttons:
```tsx
<Button
  variant="ghost"
  size="icon"
  onClick={() => setIsDuplicateDialogOpen(true)}
  title="Duplicate lesson with students and materials"
>
  <Copy className="h-4 w-4" />
</Button>
```

Add dialog:
```tsx
<DuplicateLessonDialog
  open={isDuplicateDialogOpen}
  onOpenChange={setIsDuplicateDialogOpen}
  lesson={lesson}
  onSuccess={onDuplicate}
/>
```

### 5. Props Updates

Add `onDuplicate` callback to `LessonCardProps` interface so parent components can refresh their lesson lists after duplication.

---

## Technical Details

### Dialog Form Fields
- **Title**: Text input, default: `{original title} (Copy)`
- **Day of Week**: Dropdown selector (required)
- **Start Time**: Time input (pre-filled from original)
- **End Time**: Time input (pre-filled from original)
- **Copy Options**:
  - Checkbox: "Include enrolled students" (default: checked)
  - Checkbox: "Include lesson materials" (default: checked)

### Session Name Generation
The session name must be unique. Generate using:
```typescript
const generateSessionName = (title: string, day: number) => {
  const dayName = DAYS[day].toLowerCase();
  const slug = title.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
  return `${slug}_${dayName}_${Date.now()}`;
};
```

### Storage File Copying
Since Supabase Storage doesn't have a native "copy" operation, we need to:
1. Download the original file
2. Upload with a new path under the new lesson ID folder

### Error Handling
- Wrap entire operation in try/catch
- If any step fails after lesson creation, show partial success message
- Consider transaction-like behavior (cleanup on failure)

---

## Files Changed Summary

| File | Change |
|------|--------|
| `src/components/lessons/DuplicateLessonDialog.tsx` | New component |
| `src/components/lessons/LessonCard.tsx` | Add duplicate button + dialog |
| `src/components/admin/AdminOwnLessons.tsx` | Add duplicate button + dialog |
| `src/components/admin/AllLessonsView.tsx` | Add duplicate button + dialog |
| `src/pages/teacher/Lessons.tsx` | Add handler for lesson duplication refresh |

