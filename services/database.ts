import { supabase } from '../lib/supabaseClient';
import { Student, AnswerKey } from '../types';

export const db = {
  // Students
  async getStudents(userId: string): Promise<Student[]> {
    try {
      const { data, error } = await supabase
        .from('students')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error('Error fetching students:', error);
        return [];
      }
      
      return data || [];
    } catch (err) {
      console.error('Exception fetching students:', err);
      return [];
    }
  },

  async saveStudent(userId: string, student: Student): Promise<void> {
    const { error } = await supabase
      .from('students')
      .upsert({
        ...student,
        user_id: userId,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'id,user_id'
      });
    
    if (error) {
      console.error('Error saving student:', error);
      throw error;
    }
  },

  async deleteStudent(userId: string, studentId: string): Promise<void> {
    const { error } = await supabase
      .from('students')
      .delete()
      .eq('user_id', userId)
      .eq('id', studentId);
    
    if (error) {
      console.error('Error deleting student:', error);
      throw error;
    }
  },

  async syncStudents(userId: string, students: Student[]): Promise<void> {
    // Batch upsert all students
    const studentsWithUserId = students.map(student => ({
      ...student,
      user_id: userId,
      updated_at: new Date().toISOString()
    }));

    const { error } = await supabase
      .from('students')
      .upsert(studentsWithUserId, {
        onConflict: 'id,user_id'
      });
    
    if (error) {
      console.error('Error syncing students:', error);
      throw error;
    }
  },

  // Answer Keys
  async getAnswerKey(userId: string): Promise<AnswerKey> {
    try {
      const { data, error } = await supabase
        .from('answer_keys')
        .select('*')
        .eq('user_id', userId)
        .single();
      
      if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
        console.error('Error fetching answer key:', error);
      }
      
      return data?.answer_key || {};
    } catch (err) {
      console.error('Exception fetching answer key:', err);
      return {};
    }
  },

  async saveAnswerKey(userId: string, answerKey: AnswerKey): Promise<void> {
    const { error } = await supabase
      .from('answer_keys')
      .upsert({
        user_id: userId,
        answer_key: answerKey,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'user_id'
      });
    
    if (error) {
      console.error('Error saving answer key:', error);
      throw error;
    }
  }
};
