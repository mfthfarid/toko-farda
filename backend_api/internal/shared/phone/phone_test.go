package phone

import "testing"

func TestNormalize(t *testing.T) {
	tests := []struct {
		name    string
		input   string
		want    string
		wantErr bool
	}{
		{name: "08 biasa", input: "081234567890", want: "081234567890"},
		{name: "+62", input: "+6281234567890", want: "081234567890"},
		{name: "62 tanpa plus", input: "6281234567890", want: "081234567890"},
		{name: "dengan spasi", input: "+62 812 3456 7890", want: "081234567890"},
		{name: "dengan tanda hubung", input: "0812-3456-7890", want: "081234567890"},
		{name: "dengan titik", input: "0812.3456.7890", want: "081234567890"},
		{name: "campuran pemisah", input: "+62 812-3456.7890", want: "081234567890"},
		{name: "panjang minimum 10 digit", input: "0812345678", want: "0812345678"},
		{name: "panjang maksimum 14 digit", input: "08123456789012", want: "08123456789012"},
		{name: "tolak awalan 8 tanpa 0", input: "81234567890", wantErr: true},
		{name: "tolak kosong", input: "", wantErr: true},
		{name: "tolak spasi saja", input: "   ", wantErr: true},
		{name: "tolak terlalu pendek", input: "081234567", wantErr: true},
		{name: "tolak terlalu panjang", input: "081234567890123", wantErr: true},
		{name: "tolak huruf", input: "0812abcd7890", wantErr: true},
		{name: "tolak kode negara asing", input: "+14155552671", wantErr: true},
		{name: "tolak telepon rumah 021", input: "0215551234", wantErr: true},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			got, err := Normalize(tc.input)
			if tc.wantErr {
				if err == nil {
					t.Fatalf("Normalize(%q) = %q, diharapkan error", tc.input, got)
				}
				return
			}
			if err != nil {
				t.Fatalf("Normalize(%q) mengembalikan error tak terduga: %v", tc.input, err)
			}
			if got != tc.want {
				t.Fatalf("Normalize(%q) = %q, ingin %q", tc.input, got, tc.want)
			}
		})
	}
}
